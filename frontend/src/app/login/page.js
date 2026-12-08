import AuthShell from "../../components/auth/auth-shell";
import LoginForm from "../../components/auth/login-form";

export const metadata = {
  title: "Log in | EWU ResearchHub",
  description: "Log in to the EWU ResearchHub frontend preview.",
};

export default function LoginPage() {
  return (
    <AuthShell
      alternateHref="/register"
      alternateLinkText="Create an account"
      alternatePrompt="New to ResearchHub?"
      description="Sign in to continue exploring research and collaboration opportunities."
      title="Welcome back"
    >
      <LoginForm />
    </AuthShell>
  );
}
