import { GOOGLE_CLOUD_PROJECT_ID } from '@/src/lib/googleWorkspaceAuth';

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  isUnread: boolean;
}

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  webViewLink?: string;
  size?: string;
}

export interface GoogleTaskListSummary {
  id: string;
  title: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  status: 'needsAction' | 'completed';
}

export interface GoogleCalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  htmlLink?: string;
}

export interface GoogleContactItem {
  resourceName: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
}

export interface GoogleChatSpaceItem {
  name: string;
  displayName: string;
  spaceType?: string;
}

export interface GoogleChatMessageItem {
  name: string;
  text: string;
  senderName: string;
  createTime: string;
}

export class GoogleWorkspaceAuthError extends Error {
  constructor(message = 'Google Workspace access token expired or missing.') {
    super(message);
    this.name = 'GoogleWorkspaceAuthError';
  }
}

export class GoogleChatConfigError extends Error {
  consoleUrl: string;
  constructor(message: string, consoleUrl: string) {
    super(message);
    this.name = 'GoogleChatConfigError';
    this.consoleUrl = consoleUrl;
  }
}

async function googleFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new GoogleWorkspaceAuthError();
  }

  if (res.status === 204) {
    return {} as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMessage =
      typeof data?.error?.message === 'string'
        ? data.error.message
        : `Google API returned ${res.status}`;
    if (
      url.startsWith('https://chat.googleapis.com/') &&
      (res.status === 404 || apiMessage.toLowerCase().includes('chat app not found'))
    ) {
      const consoleUrl = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${GOOGLE_CLOUD_PROJECT_ID}`;
      throw new GoogleChatConfigError(
        'Google Chat app not found or account is not a Business/Enterprise Workspace account. Configure the Chat app in Google Cloud Console first.',
        consoleUrl
      );
    }
    throw new Error(apiMessage);
  }
  return data as T;
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let pickerLoaderPromise: Promise<void> | null = null;

function loadGooglePickerApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Picker is only available in the browser.'));
  }
  const win = window as unknown as {
    gapi?: { load: (api: string, cb: () => void) => void };
    google?: { picker?: unknown };
  };
  if (win.google?.picker) {
    return Promise.resolve();
  }
  if (pickerLoaderPromise) {
    return pickerLoaderPromise;
  }

  pickerLoaderPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://apis.google.com/js/api.js"]'
    );
    const onScriptReady = () => {
      const gapi = (window as unknown as { gapi?: { load: (api: string, opts: { callback: () => void; onerror: () => void }) => void } }).gapi;
      if (!gapi) {
        reject(new Error('Google API script loaded without gapi global.'));
        return;
      }
      gapi.load('picker', {
        callback: () => resolve(),
        onerror: () => reject(new Error('Failed to load Google Picker library.')),
      });
    };

    if (existing) {
      onScriptReady();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.onload = onScriptReady;
    script.onerror = () => reject(new Error('Failed to load Google API script.'));
    document.head.appendChild(script);
  });

  return pickerLoaderPromise;
}

export const googleWorkspaceService = {
  // ---------------- GMAIL ----------------
  async listGmailMessages(accessToken: string, maxResults = 15): Promise<GmailMessageSummary[]> {
    const listData = await googleFetch<{ messages?: { id: string; threadId: string }[] }>(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
      accessToken
    );
    const items = listData.messages ?? [];
    const details = await Promise.all(
      items.map((item) =>
        googleFetch<{
          id: string;
          threadId: string;
          snippet?: string;
          labelIds?: string[];
          payload?: { headers?: { name: string; value: string }[] };
        }>(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(
            item.id
          )}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
          accessToken
        )
      )
    );

    return details.map((msg) => {
      const headers = msg.payload?.headers ?? [];
      const find = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';
      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: find('Subject') || '(No subject)',
        from: find('From') || 'Unknown sender',
        date: find('Date') || '',
        snippet: msg.snippet ?? '',
        isUnread: Array.isArray(msg.labelIds) ? msg.labelIds.includes('UNREAD') : false,
      };
    });
  },

  async createGmailDraft(
    accessToken: string,
    to: string,
    subject: string,
    bodyText: string
  ): Promise<{ id: string }> {
    const raw = encodeBase64Url(
      `To: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n${bodyText}`
    );
    return googleFetch<{ id: string }>(
      'https://gmail.googleapis.com/gmail/v1/users/me/drafts',
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ message: { raw } }),
      }
    );
  },

  async sendGmailMessage(
    accessToken: string,
    to: string,
    subject: string,
    bodyText: string
  ): Promise<{ id: string }> {
    const raw = encodeBase64Url(
      `To: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/plain; charset="UTF-8"\r\n\r\n${bodyText}`
    );
    return googleFetch<{ id: string }>(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({ raw }),
      }
    );
  },

  // ---------------- GOOGLE DRIVE & PICKER ----------------
  async listDriveFiles(accessToken: string, query = ''): Promise<DriveFileSummary[]> {
    const params = new URLSearchParams({
      pageSize: '25',
      fields: 'files(id,name,mimeType,modifiedTime,webViewLink,size)',
      orderBy: 'modifiedTime desc',
      q: query.trim()
        ? `trashed = false and name contains '${query.trim().replace(/'/g, "\\'")}'`
        : 'trashed = false',
    });
    const data = await googleFetch<{ files?: DriveFileSummary[] }>(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      accessToken
    );
    return data.files ?? [];
  },

  async deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
    await googleFetch<Record<string, never>>(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
      accessToken,
      { method: 'DELETE' }
    );
  },

  async openDrivePicker(accessToken: string): Promise<DriveFileSummary[]> {
    await loadGooglePickerApi();

    return new Promise((resolve, reject) => {
      try {
        const pickerOrigin =
          window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
            ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
            : window.location.origin;

        const googleAny = (window as unknown as {
          google: {
            picker: {
              PickerBuilder: new () => {
                addView: (view: unknown) => unknown;
                setOAuthToken: (token: string) => unknown;
                setCallback: (cb: (data: { action: string; docs?: Array<{ id: string; name: string; mimeType: string; url?: string }> }) => void) => unknown;
                setOrigin: (origin: string) => unknown;
                build: () => { setVisible: (visible: boolean) => void };
              };
              ViewId: { DOCS: unknown };
              Action: { PICKED: string; CANCEL: string };
            };
          };
        }).google;

        const builder = new googleAny.picker.PickerBuilder();
        (builder.addView(googleAny.picker.ViewId.DOCS) as typeof builder);
        (builder.setOAuthToken(accessToken) as typeof builder);
        (builder.setOrigin(pickerOrigin) as typeof builder);
        (builder.setCallback((data) => {
          if (data.action === googleAny.picker.Action.PICKED) {
            const docs = (data.docs ?? []).map((d) => ({
              id: d.id,
              name: d.name,
              mimeType: d.mimeType,
              modifiedTime: new Date().toISOString(),
              webViewLink: d.url,
            }));
            resolve(docs);
          } else if (data.action === googleAny.picker.Action.CANCEL) {
            resolve([]);
          }
        }) as typeof builder);

        const picker = builder.build();
        picker.setVisible(true);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Could not open Google Picker.'));
      }
    });
  },

  // ---------------- GOOGLE TASKS ----------------
  async listTaskLists(accessToken: string): Promise<GoogleTaskListSummary[]> {
    const data = await googleFetch<{ items?: GoogleTaskListSummary[] }>(
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
      accessToken
    );
    return data.items ?? [];
  },

  async listTasks(accessToken: string, taskListId = '@default'): Promise<GoogleTaskItem[]> {
    const data = await googleFetch<{ items?: GoogleTaskItem[] }>(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks?showCompleted=true&maxResults=40`,
      accessToken
    );
    return data.items ?? [];
  },

  async createTask(
    accessToken: string,
    taskListId: string,
    title: string,
    notes?: string,
    dueIsoDate?: string
  ): Promise<GoogleTaskItem> {
    return googleFetch<GoogleTaskItem>(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          title,
          notes: notes || undefined,
          due: dueIsoDate ? `${dueIsoDate}T00:00:00.000Z` : undefined,
        }),
      }
    );
  },

  async updateTaskStatus(
    accessToken: string,
    taskListId: string,
    taskId: string,
    status: 'needsAction' | 'completed'
  ): Promise<GoogleTaskItem> {
    return googleFetch<GoogleTaskItem>(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
      accessToken,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },

  async deleteTask(accessToken: string, taskListId: string, taskId: string): Promise<void> {
    await googleFetch<Record<string, never>>(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
      accessToken,
      { method: 'DELETE' }
    );
  },

  // ---------------- GOOGLE CALENDAR ----------------
  async listUpcomingCalendarEvents(
    accessToken: string,
    maxResults = 15
  ): Promise<GoogleCalendarEventItem[]> {
    const params = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      timeMin: new Date().toISOString(),
      maxResults: String(maxResults),
    });
    const data = await googleFetch<{
      items?: Array<{
        id: string;
        summary?: string;
        description?: string;
        location?: string;
        htmlLink?: string;
        start?: { dateTime?: string; date?: string };
        end?: { dateTime?: string; date?: string };
      }>;
    }>(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`, accessToken);

    return (data.items ?? []).map((ev) => ({
      id: ev.id,
      summary: ev.summary || '(Untitled event)',
      description: ev.description,
      location: ev.location,
      start: ev.start?.dateTime || ev.start?.date || '',
      end: ev.end?.dateTime || ev.end?.date || '',
      htmlLink: ev.htmlLink,
    }));
  },

  async createCalendarEvent(
    accessToken: string,
    summary: string,
    startIso: string,
    endIso: string,
    description?: string
  ): Promise<GoogleCalendarEventItem> {
    const ev = await googleFetch<{
      id: string;
      summary?: string;
      description?: string;
      htmlLink?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
    }>('https://www.googleapis.com/calendar/v3/calendars/primary/events', accessToken, {
      method: 'POST',
      body: JSON.stringify({
        summary,
        description: description || undefined,
        start: { dateTime: startIso },
        end: { dateTime: endIso },
      }),
    });

    return {
      id: ev.id,
      summary: ev.summary || summary,
      description: ev.description,
      start: ev.start?.dateTime || ev.start?.date || startIso,
      end: ev.end?.dateTime || ev.end?.date || endIso,
      htmlLink: ev.htmlLink,
    };
  },

  async deleteCalendarEvent(accessToken: string, eventId: string): Promise<void> {
    await googleFetch<Record<string, never>>(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
      accessToken,
      { method: 'DELETE' }
    );
  },

  // ---------------- GOOGLE CONTACTS (PEOPLE API) ----------------
  async listGoogleContacts(accessToken: string, pageSize = 50): Promise<GoogleContactItem[]> {
    const data = await googleFetch<{
      connections?: Array<{
        resourceName: string;
        names?: Array<{ displayName?: string }>;
        emailAddresses?: Array<{ value?: string }>;
        phoneNumbers?: Array<{ value?: string }>;
        organizations?: Array<{ name?: string }>;
      }>;
    }>(
      `https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,organizations&pageSize=${pageSize}`,
      accessToken
    );

    return (data.connections ?? []).map((p) => ({
      resourceName: p.resourceName,
      fullName: p.names?.[0]?.displayName || p.emailAddresses?.[0]?.value || 'Unnamed contact',
      email: p.emailAddresses?.[0]?.value || '',
      phone: p.phoneNumbers?.[0]?.value || '',
      company: p.organizations?.[0]?.name || '',
    }));
  },

  // ---------------- GOOGLE CHAT ----------------
  async listChatSpaces(accessToken: string): Promise<GoogleChatSpaceItem[]> {
    const data = await googleFetch<{ spaces?: GoogleChatSpaceItem[] }>(
      'https://chat.googleapis.com/v1/spaces',
      accessToken
    );
    return data.spaces ?? [];
  },

  async listChatMessages(
    accessToken: string,
    spaceName: string
  ): Promise<GoogleChatMessageItem[]> {
    const data = await googleFetch<{
      messages?: Array<{
        name: string;
        text?: string;
        createTime?: string;
        sender?: { displayName?: string; name?: string };
      }>;
    }>(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=20`, accessToken);

    return (data.messages ?? []).map((m) => ({
      name: m.name,
      text: m.text ?? '',
      senderName: m.sender?.displayName || m.sender?.name || 'Workspace User',
      createTime: m.createTime ?? '',
    }));
  },

  async sendChatMessage(
    accessToken: string,
    spaceName: string,
    text: string
  ): Promise<GoogleChatMessageItem> {
    const m = await googleFetch<{
      name: string;
      text?: string;
      createTime?: string;
      sender?: { displayName?: string; name?: string };
    }>(`https://chat.googleapis.com/v1/${spaceName}/messages`, accessToken, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    return {
      name: m.name,
      text: m.text ?? text,
      senderName: m.sender?.displayName || 'You',
      createTime: m.createTime ?? new Date().toISOString(),
    };
  },
};
