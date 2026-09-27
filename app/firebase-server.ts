const FIREBASE_API_KEY = "AIzaSyDxhpgwE95ddiqzeaya1F_Lh9j47ZTj2Fs";

export type FirebaseIdentity = {
  userId: string;
  email: string;
  displayName: string;
  photoUrl: string;
  emailVerified: boolean;
};

export async function requireFirebaseIdentity(
  request: Request,
): Promise<FirebaseIdentity> {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";
  if (!token) throw new Error("unauthorized");
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    },
  );
  if (!response.ok) throw new Error("unauthorized");
  const data = (await response.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      displayName?: string;
      photoUrl?: string;
      emailVerified?: boolean;
    }>;
  };
  const user = data.users?.[0];
  if (!user?.localId || !user.email) throw new Error("unauthorized");
  return {
    emailVerified: user.emailVerified === true,
    userId: user.localId,
    email: user.email,
    displayName: user.displayName || user.email.split("@")[0],
    photoUrl: user.photoUrl || "",
  };
}
