import { api } from "@/boot/axios";
import { SERVER_URL } from "@/constants";
import { generateCodeChallenge, generateVerifier } from "@/utils";

const CLIENT_ID = import.meta.env.CLIENT_ID || "";
const REDIRECT_URI = `${window.location.origin}/callback`;
const SERVER_BASE_URI = import.meta.env.SERVER_BASE_URI || "";

export async function signIn() {
  const codeVerifier = generateVerifier();
  localStorage.setItem("code_verifier", codeVerifier);
  const state = crypto.randomUUID();
  localStorage.setItem("state", state);

  const challenge = await generateCodeChallenge(codeVerifier);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    state: state,
    scope: "openid profile email",
    response_type: "code",
    code_challenge: challenge,
    code_challenge_method: "S256"
  });

  if (!import.meta.env.DEV) {
    try {
      const res = await api.get(SERVER_URL.AUTHORIZE, {
        params
      });
      window.location.replace(res.request.responseURL);
    } catch {
      window.location.replace("/login");
    }
  } else {
    const authorizeUrl = new URL(SERVER_BASE_URI + SERVER_URL.AUTHORIZE);
    authorizeUrl.search = params.toString();

    window.location.replace(authorizeUrl.toString());
  }
}

export async function handleCallback() {
  const searchParams = new URLSearchParams(window.location.search);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const storedState = localStorage.getItem("state");

  if (code && state === storedState) {
    const codeVerifier = localStorage.getItem("code_verifier");

    try {
      const res = await api.post(
        SERVER_URL.TOKEN,
        new URLSearchParams({
          client_id: CLIENT_ID,
          redirect_uri: REDIRECT_URI,
          code: code,
          code_verifier: codeVerifier || "",
          grant_type: "authorization_code"
        })
      );

      return res;
    } catch {
      window.location.replace("/login");
    } finally {
      localStorage.removeItem("code_verifier");
      localStorage.removeItem("state");
    }
  }
  return null;
}

export async function signOut(idToken: string) {
  const params = new URLSearchParams({
    id_token_hint: idToken,
    client_id: CLIENT_ID,
    post_logout_redirect_uri: `${window.location.origin}`
  });

  if (!import.meta.env.DEV) {
    try {
      const res = await api.post(SERVER_URL.LOGOUT, params);
      window.location.replace(res.request.responseURL);
    } catch {
      window.location.replace("/login");
    }
  } else {
    const logoutUrl = new URL(SERVER_BASE_URI + SERVER_URL.LOGOUT);
    logoutUrl.search = params.toString();

    window.location.replace(logoutUrl.toString());
  }
}
