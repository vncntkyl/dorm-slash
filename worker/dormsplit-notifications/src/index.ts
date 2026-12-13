export interface Env {
	FIREBASE_PROJECT_ID: string;
	FIREBASE_CLIENT_EMAIL: string;
	FIREBASE_PRIVATE_KEY: string;
	FIREBASE_WEB_API_KEY: string;
	ALLOWED_ORIGINS: string;
}

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';

const FIREBASE_MESSAGING_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

// ------------------------------------
// CORS
// ------------------------------------
function corsHeaders(request: Request, env: Env): Headers {
	const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim());

	const origin = request.headers.get('Origin');

	const headers = new Headers({
		'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
		'Access-Control-Allow-Headers': 'Authorization, Content-Type',
		'Access-Control-Max-Age': '86400',
		Vary: 'Origin',
	});

	if (origin && allowedOrigins.includes(origin)) {
		headers.set('Access-Control-Allow-Origin', origin);
	}

	return headers;
}
function jsonResponse(request: Request, env: Env, data: unknown, status = 200): Response {
	const headers = corsHeaders(request, env);
	headers.set('Content-Type', 'application/json');

	return new Response(JSON.stringify(data), {
		status,
		headers,
	});
}

// ------------------------------------
// GOOGLE OAUTH
// ------------------------------------

function base64UrlEncode(data: Uint8Array): string {
	let binary = '';

	for (const byte of data) {
		binary += String.fromCharCode(byte);
	}

	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeJSON(data: object): string {
	return base64UrlEncode(new TextEncoder().encode(JSON.stringify(data)));
}

async function createAccessToken(env: Env): Promise<string> {
	const now = Math.floor(Date.now() / 1000);

	const header = {
		alg: 'RS256',
		typ: 'JWT',
	};

	const payload = {
		iss: env.FIREBASE_CLIENT_EMAIL,
		scope: [FIREBASE_MESSAGING_SCOPE, FIRESTORE_SCOPE].join(' '),
		aud: GOOGLE_TOKEN_URL,
		iat: now,
		exp: now + 3600,
	};

	const unsignedToken = [encodeJSON(header), encodeJSON(payload)].join('.');

	const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');

	const pemContents = privateKey
		.replace(/-----BEGIN PRIVATE KEY-----/, '')
		.replace(/-----END PRIVATE KEY-----/, '')
		.replace(/\s/g, '');

	const binaryKey = Uint8Array.from(atob(pemContents), (char) => char.charCodeAt(0));

	const cryptoKey = await crypto.subtle.importKey(
		'pkcs8',
		binaryKey.buffer as ArrayBuffer,
		{
			name: 'RSASSA-PKCS1-v1_5',
			hash: 'SHA-256',
		},
		false,
		['sign'],
	);

	const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, new TextEncoder().encode(unsignedToken));

	const jwt = `${unsignedToken}.${base64UrlEncode(new Uint8Array(signature))}`;

	const response = await fetch(GOOGLE_TOKEN_URL, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
		},
		body: new URLSearchParams({
			grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
			assertion: jwt,
		}),
	});

	const result = (await response.json()) as {
		access_token?: string;
		error?: string;
		error_description?: string;
	};

	if (!response.ok || !result.access_token) {
		throw new Error(result.error_description || result.error || 'Google OAuth authentication failed');
	}

	return result.access_token;
}

// ------------------------------------
// FIREBASE AUTHENTICATION
// ------------------------------------

async function verifyFirebaseUser(idToken: string, env: Env): Promise<string | null> {
	const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_WEB_API_KEY}`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			idToken,
		}),
	});

	if (!response.ok) {
		return null;
	}

	const result = (await response.json()) as {
		users?: {
			localId: string;
			disabled?: boolean;
		}[];
	};

	const user = result.users?.[0];

	if (!user || user.disabled) {
		return null;
	}

	return user.localId;
}

// ------------------------------------
// FIRESTORE DEVICE OWNERSHIP
// ------------------------------------

interface FirestoreDocument {
	name: string;
	fields?: Record<string, any>;
}

function getStringField(fields: Record<string, any> | undefined, key: string): string {
	return fields?.[key]?.stringValue ?? '';
}

async function getRecipientNotification(recipientId: string, recipientFID: string, accessToken: string, env: Env) {
	const documentPath = ['users', recipientId, 'notifications', recipientFID].map(encodeURIComponent).join('/');

	const url =
		`https://firestore.googleapis.com/v1/projects/` +
		`${encodeURIComponent(env.FIREBASE_PROJECT_ID)}` +
		`/databases/(default)/documents/${documentPath}`;

	const response = await fetch(url, {
		headers: {
			Authorization: `Bearer ${accessToken}`,
		},
	});

	if (response.status === 404) {
		return null;
	}

	if (!response.ok) {
		const error = await response.text();

		console.error('Firestore lookup failed:', error);

		throw new Error('Unable to verify device ownership');
	}

	return (await response.json()) as FirestoreDocument;
}

async function getRecipientFIDs(recipientUid: string, accessToken: string, env: Env): Promise<string[]> {
	const path = ['users', recipientUid, 'pushDevices'].map(encodeURIComponent).join('/');

	const baseUrl =
		`https://firestore.googleapis.com/v1/projects/` +
		`${encodeURIComponent(env.FIREBASE_PROJECT_ID)}` +
		`/databases/(default)/documents/${path}`;

	const fids: string[] = [];
	let pageToken: string | undefined;

	do {
		const url = new URL(baseUrl);
		url.searchParams.set('pageSize', '100');

		if (pageToken) {
			url.searchParams.set('pageToken', pageToken);
		}

		const response = await fetch(url, {
			headers: {
				Authorization: `Bearer ${accessToken}`,
			},
		});

		if (!response.ok) {
			console.error('Device lookup failed:', await response.text());
			throw new Error('Unable to retrieve recipient devices');
		}

		const result = (await response.json()) as {
			documents?: FirestoreDocument[];
			nextPageToken?: string;
		};

		for (const document of result.documents ?? []) {
			const fid = document.name.split('/').pop();

			if (fid) fids.push(fid);
		}

		pageToken = result.nextPageToken;
	} while (pageToken);

	return fids;
}

// ------------------------------------
// FCM NOTIFICATION
// ------------------------------------

async function sendFCMNotification(
	installationId: string,
	title: string,
	body: string,
	data: Record<string, string> | undefined,
	accessToken: string,
	env: Env,
) {
	const url = `https://fcm.googleapis.com/v1/projects/` + `${env.FIREBASE_PROJECT_ID}/messages:send`;
	console.log('Sending to FID:', installationId);
	console.log('Firebase project:', env.FIREBASE_PROJECT_ID);
	const message = {
		message: {
			fid: installationId,
			notification: {
				title,
				body,
			},
			...(data && Object.keys(data).length > 0 ? { data } : {}),
		},
	};

	const response = await fetch(url, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${accessToken}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(message),
	});

	const result = (await response.json()) as {
		name?: string;
		error?: {
			code?: number;
			message?: string;
			status?: string;
		};
	};

	if (!response.ok) {
		console.error('FCM sending failed:', result.error);

		throw new Error(result.error?.message || 'FCM notification failed');
	}

	return result;
}

function getMapFields(fields: Record<string, any> | undefined, key: string): Record<string, any> {
	return fields?.[key]?.mapValue?.fields ?? {};
}

function getParams(fields: Record<string, any> | undefined): Record<string, string> {
	const rawParams = getMapFields(fields, 'params');

	return Object.fromEntries(Object.entries(rawParams).map(([key, value]) => [key, value?.stringValue ?? '']));
}

function replacePlaceholders(template: string, params: Record<string, string>): string {
	return template.replace(/\{(\w+)\}/g, (match, key) => {
		return params[key] ?? match;
	});
}

// ------------------------------------
// WORKER
// ------------------------------------

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim());

		const origin = request.headers.get('Origin');

		if (origin && !allowedOrigins.includes(origin)) {
			return new Response('Origin not allowed', {
				status: 403,
			});
		}

		if (request.method === 'OPTIONS') {
			return new Response(null, {
				status: 204,
				headers: corsHeaders(request, env),
			});
		}

		if (request.method === 'GET' && url.pathname === '/health') {
			return jsonResponse(request, env, {
				success: true,
				message: 'DormSplit Notification API is running!',
			});
		}

		if (request.method === 'POST' && url.pathname === '/send') {
			try {
				// 1. Get Firebase ID token

				const authorization = request.headers.get('Authorization');

				const idToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

				if (!idToken) {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Missing authentication token',
						},
						401,
					);
				}

				// 2. Verify Firebase user

				const uid = await verifyFirebaseUser(idToken, env);

				if (!uid) {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Invalid or expired Firebase token',
						},
						401,
					);
				}

				// 3. Parse request body

				let payload: {
					recipientId?: string;
					notificationId?: string;
				};

				try {
					payload = await request.json();
				} catch {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Invalid JSON request body',
						},
						400,
					);
				}

				const { recipientId, notificationId } = payload;

				if (typeof recipientId !== 'string' || !recipientId.trim() || typeof notificationId !== 'string' || !notificationId.trim()) {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Recipient UID and notification ID are required',
						},
						400,
					);
				}

				// 4. Generate Google access token

				const accessToken = await createAccessToken(env);

				// 5. Verify that the device belongs to the caller

				const notification = await getRecipientNotification(recipientId, notificationId, accessToken, env);
				if (!notification) {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Notification not found',
						},
						404,
					);
				}

				const fields = notification.fields;

				const actorUid = getStringField(fields, 'userId');
				const title = getStringField(fields, 'title');

				const bodyTemplate = getStringField(fields, 'body');
				const notificationParams = getParams(fields);

				const body = replacePlaceholders(bodyTemplate, notificationParams);

				// 5. Verify the authenticated user is the notification actor

				console.log(actorUid, uid)
				// if (actorUid !== uid) {
				// 	return jsonResponse(
				// 		request,
				// 		env,
				// 		{
				// 			success: false,
				// 			message: 'You are not authorized to send this notification',
				// 		},
				// 		403,
				// 	);
				// }

				if (!title || !body) {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Notification title or body is missing',
						},
						400,
					);
				}

				const fids = await getRecipientFIDs(recipientId, accessToken, env);

				if (fids.length === 0) {
					return jsonResponse(request, env, {
						success: true,
						message: 'Notification saved, but recipient has no registered devices',
						sent: 0,
					});
				}

				const params = fields?.params?.mapValue?.fields ?? {};

				const data: Record<string, string> = {
					notificationId,
					url: getStringField(fields, 'url'),
				};

				for (const [key, value] of Object.entries(params)) {
					if (typeof (value as any)?.stringValue === 'string') {
						data[key] = (value as any).stringValue;
					}
				}

				// 6. Send notification through FCM

				const results = await Promise.allSettled(fids.map((fid) => sendFCMNotification(fid, title, body, data, accessToken, env)));

				const sent = results.filter((result) => result.status === 'fulfilled').length;

				const failed = results.length - sent;

				console.log(`Push notifications: ${sent} sent, ${failed} failed`);

				if (sent === 0) {
					return jsonResponse(
						request,
						env,
						{
							success: false,
							message: 'Failed to send notification to all recipient devices',
							sent,
							failed,
						},
						502,
					);
				}

				return jsonResponse(request, env, {
					success: true,
					message: 'Push notification sent',
					sent,
					failed,
				});
			} catch (error) {
				console.error('Notification API error:', error);

				return jsonResponse(
					request,
					env,
					{
						success: false,
						message: 'Failed to send notification',
					},
					500,
				);
			}
		}

		return jsonResponse(
			request,
			env,
			{
				success: false,
				message: 'Route not found',
			},
			404,
		);
	},
} satisfies ExportedHandler<Env>;
