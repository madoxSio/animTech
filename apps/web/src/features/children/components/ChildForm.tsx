'use client';

import type { ChildFile, ChildOption } from '@animtech/shared';
import { useRouter } from 'next/navigation';
import { type ComponentProps, type FormEvent, type ReactNode, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { HttpError, http } from '@/lib/api/client';
import { ERRORS } from '../labels';
import { GUARDIAN_SLOTS, PICKUP_SLOTS, readChildForm } from '../read-form';

function Group({ title, hint, children }: { title: string; hint?: string | undefined; children: ReactNode }) {
  return (
    <fieldset className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="font-medium">
        {title}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Field({ label, name, ...props }: { label: string; name: string } & ComponentProps<'input'>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} maxLength={120} {...props} />
    </div>
  );
}

function LongField({ label, name, ...props }: { label: string; name: string } & ComponentProps<'textarea'>) {
  return (
    <div className="space-y-1.5 sm:col-span-2">
      <Label htmlFor={name}>{label}</Label>
      <Textarea id={name} name={name} rows={2} maxLength={500} {...props} />
    </div>
  );
}

function Answer({ label, name, value }: { label: string; name: string; value: boolean | null | undefined }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <NativeSelect id={name} name={name} defaultValue={value == null ? '' : value ? 'yes' : 'no'}>
        <option value="">Non renseigné</option>
        <option value="yes">Oui</option>
        <option value="no">Non</option>
      </NativeSelect>
    </div>
  );
}

export function ChildForm({ file }: { file?: ChildFile }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const child = file?.child;
  const record = file?.record;
  const health = record?.health;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = JSON.stringify(readChildForm(new FormData(e.currentTarget)));
    setPending(true);
    setError(null);
    try {
      const saved = await http<ChildOption>(child ? `/children/${child.id}` : '/children', {
        method: child ? 'PUT' : 'POST',
        body,
      });
      router.push(`/children/${saved.id}`);
      router.refresh();
    } catch (err) {
      const code = err instanceof HttpError ? err.body?.error : undefined;
      setError(ERRORS[code ?? ''] ?? 'Enregistrement impossible, réessaie.');
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" aria-label="Fiche du jeune">
      <Group title="Le jeune">
        <Field label="Nom" name="lastName" defaultValue={child?.lastName} required maxLength={60} />
        <Field label="Prénom" name="firstName" defaultValue={child?.firstName} required maxLength={60} />
        <Field
          label="Date de naissance"
          name="birthDate"
          type="date"
          defaultValue={child?.birthDate}
          required
        />
        <Field label="Lieu de naissance" name="birthPlace" defaultValue={record?.birthPlace} />
        <div className="space-y-1.5">
          <Label htmlFor="sex">Sexe</Label>
          <NativeSelect id="sex" name="sex" defaultValue={record?.sex ?? ''}>
            <option value="">Non renseigné</option>
            <option value="F">Fille</option>
            <option value="M">Garçon</option>
          </NativeSelect>
        </div>
        <Field label="École" name="school" defaultValue={record?.school} />
        <Field label="Classe" name="schoolClass" defaultValue={record?.schoolClass} maxLength={60} />
      </Group>

      {GUARDIAN_SLOTS.map((i) => {
        const g = record?.guardians[i];
        const id = `guardian${i}`;
        return (
          <Group key={id} title={`Responsable légal ${i + 1}`} hint={i === 1 ? 'Facultatif' : undefined}>
            <Field label="Nom" name={`${id}.lastName`} defaultValue={g?.lastName} />
            <Field label="Prénom" name={`${id}.firstName`} defaultValue={g?.firstName} />
            <Field
              label="Téléphone mobile"
              name={`${id}.mobilePhone`}
              type="tel"
              defaultValue={g?.mobilePhone}
              maxLength={30}
            />
            <Field
              label="Téléphone domicile"
              name={`${id}.homePhone`}
              type="tel"
              defaultValue={g?.homePhone}
              maxLength={30}
            />
            <Field label="Email" name={`${id}.email`} type="email" defaultValue={g?.email} />
            <Field label="Adresse" name={`${id}.address`} defaultValue={g?.address} maxLength={200} />
            <Field
              label="Code postal"
              name={`${id}.postalCode`}
              inputMode="numeric"
              defaultValue={g?.postalCode}
              maxLength={10}
            />
            <Field label="Ville" name={`${id}.city`} defaultValue={g?.city} />
          </Group>
        );
      })}

      <Group title="Personnes autorisées à venir chercher le jeune" hint="Autres que les responsables légaux">
        {PICKUP_SLOTS.map((i) => {
          const p = record?.pickupPersons[i];
          const id = `pickup${i}`;
          return (
            <div
              key={id}
              role="group"
              aria-label={`Personne autorisée ${i + 1}`}
              className="grid gap-3 border-t pt-3 sm:col-span-2 sm:grid-cols-4"
            >
              <Field label="Nom" name={`${id}.lastName`} defaultValue={p?.lastName} />
              <Field label="Prénom" name={`${id}.firstName`} defaultValue={p?.firstName} />
              <Field
                label="Téléphone"
                name={`${id}.phone`}
                type="tel"
                defaultValue={p?.phone}
                maxLength={30}
              />
              <Field
                label="Lien de parenté"
                name={`${id}.relationship`}
                defaultValue={p?.relationship}
                maxLength={60}
              />
            </div>
          );
        })}
      </Group>

      <Group title="Santé" hint="Visible par les animateurs : ils en ont besoin sur le terrain.">
        <LongField label="Allergies" name="allergies" defaultValue={health?.allergies} />
        <LongField label="Traitement en cours" name="treatment" defaultValue={health?.treatment} />
        <LongField
          label="Conduite à tenir et recommandations"
          name="instructions"
          defaultValue={health?.instructions}
          maxLength={1000}
        />
        <Field label="Régime alimentaire" name="diet" defaultValue={health?.diet} maxLength={200} />
        <Answer label="PAI (projet d'accueil individualisé)" name="hasCarePlan" value={health?.hasCarePlan} />
        <Field label="Médecin traitant" name="doctorName" defaultValue={health?.doctorName} />
        <Field
          label="Téléphone du médecin"
          name="doctorPhone"
          type="tel"
          defaultValue={health?.doctorPhone}
          maxLength={30}
        />
      </Group>

      <Group title="Autorisations et assurance">
        <Answer label="Peut rentrer seul" name="leavesAlone" value={record?.permissions.leavesAlone} />
        <Answer label="Photos et vidéos" name="photos" value={record?.permissions.photos} />
        <Answer label="Soins d'urgence" name="emergencyCare" value={record?.permissions.emergencyCare} />
        <Field label="Assurance" name="insurer" defaultValue={record?.insurance.company} />
        <Field
          label="N° de police"
          name="policyNumber"
          defaultValue={record?.insurance.policyNumber}
          maxLength={60}
        />
      </Group>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex items-center justify-end gap-3">
        <p className="text-xs text-muted-foreground">Les pièces jointes s’ajoutent ensuite, sur la fiche.</p>
        <Button type="submit" disabled={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
