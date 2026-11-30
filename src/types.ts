export type EndpointId = 'id-card' | 'passport';

export interface Endpoint {
    id: EndpointId;
    name: string;
    method: 'POST';
    path: string;
    desc: string;
    steps: string[]; // rotating progress text while a request runs
}

/** One recognised line of text and its box on the image: [x1, y1, x2, y2] in image pixels. */
export interface Line {
    text: string;
    box: [number, number, number, number];
}

/** API response: `lines` plus any extra fields (name, id number, ...). */
export interface OcrResponse {
    lines: Line[];
    [field: string]: unknown;
}

export interface Result {
    data: OcrResponse;
    seconds: number;
}

export type Status = { kind: 'info' | 'ok' | 'error'; text: string } | null;

/** A page in the menu: the dashboard or one of the OCR endpoints. */
export type RouteId = 'dashboard' | EndpointId;

/** One finished scan, kept in localStorage for the dashboard. */
export interface HistoryItem {
  id: string;
  endpoint: EndpointId;
  file: string;
  ok: boolean;
  lines: number;
  seconds: number;
  at: number; // Date.now()
  error?: string;
}

/** One API call as logged by the server. */
export interface ApiRequest {
    id?: number;
    ip?: string;
    user?: string | null;      // name of the user who owns the API key
    user_id?: number | null;
    app?: string;              // X-Client-App (only in the Redis/memory log)
    method: string;
    path: string;
    status: number;
    ms: number;
    ua?: string;
    at: number;
}
export interface IpState {
    items: ApiRequest[];
    status: 'idle' | 'loading' | 'ok' | 'forbidden' | 'error';
    error?: string;
    refresh: () => void;
    refreshing: boolean;
}