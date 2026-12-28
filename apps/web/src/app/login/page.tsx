import { LogoMark } from '@/components/layout/Logo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-primary/10 to-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <LogoMark className="mx-auto size-12" />
          <CardTitle className="text-2xl tracking-tight">
            <h1>
              <span className="font-medium">anim</span>
              <span className="text-primary">Tech</span>
            </h1>
          </CardTitle>
          <CardDescription>Le temps réel des équipes d’animation</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
