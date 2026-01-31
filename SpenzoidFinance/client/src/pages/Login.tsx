import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Login() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Call backend login endpoint (demo auto-login) then navigate to root
    const doLogin = async () => {
      try {
        await fetch('/api/login', { method: 'GET', credentials: 'include' });
      } catch (e) {
        // ignore - server might not be running
      }
      // Navigate back to root so app can re-check auth and route to dashboard
      setLocation('/');
    };
    doLogin();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-lg">Logging in…</div>
    </div>
  );
}
