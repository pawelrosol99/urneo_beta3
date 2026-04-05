import { SettingsForm } from './SettingsForm';

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Ustawienia Globalne</h1>
        <p className="text-muted-foreground">Kluczowe zmienne konfiguracyjne dla całego środowiska SaaS.</p>
      </div>

      <SettingsForm />
    </div>
  );
}
