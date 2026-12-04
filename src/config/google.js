// Client ID OAuth Google (VITE_GOOGLE_CLIENT_ID). Absent = connexion Google désactivée.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
export const isGoogleConfigured = Boolean(GOOGLE_CLIENT_ID)
