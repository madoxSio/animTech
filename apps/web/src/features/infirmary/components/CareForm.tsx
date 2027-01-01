'use client';

import type { ChildOption, RecordCareRequest } from '@animtech/shared';
import { MAX_CARE_TEXT, MAX_MEDICATION_LENGTH } from '@animtech/shared/limits';
import { type FormEvent, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { infirmaryError } from '../errors';
import { CheckField, selectClass } from './fields';

const localNow = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

interface Props {
  childOptions: ChildOption[];
  onSubmit: (input: RecordCareRequest) => Promise<void>;
  onClose: () => void;
}

export function CareForm({ childOptions, onSubmit, onClose }: Props) {
  const [childId, setChildId] = useState('');
  const [occurredAt, setOccurredAt] = useState(localNow);
  const [circumstances, setCircumstances] = useState('');
  const [care, setCare] = useState('');
  const [medicated, setMedicated] = useState(false);
  const [medication, setMedication] = useState('');
  const [paiAndPrescription, setPaiAndPrescription] = useState(false);
  const [alert, setAlert] = useState(false);
  const [samuCalled, setSamuCalled] = useState(false);
  const [firefightersCame, setFirefightersCame] = useState(false);
  const [familyInformed, setFamilyInformed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await onSubmit({
        childId,
        occurredAt: new Date(occurredAt).toISOString(),
        circumstances,
        care,
        medication: medicated ? { name: medication, paiAndPrescription } : null,
        alert,
        samuCalled,
        firefightersCame,
        familyInformed,
      });
      onClose();
    } catch (err) {
      setError(infirmaryError(err));
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Noter un soin</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submit} aria-label="Noter un soin">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="care-child">Jeune</Label>
              <select
                id="care-child"
                required
                value={childId}
                onChange={(e) => setChildId(e.target.value)}
                className={selectClass}
              >
                <option value="">Choisir un jeune…</option>
                {childOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.lastName} {c.firstName} ({c.age} ans)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="care-at">Date et heure</Label>
              <Input
                id="care-at"
                type="datetime-local"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="care-circumstances">Ce qui s’est passé</Label>
            <Textarea
              id="care-circumstances"
              required
              rows={2}
              maxLength={MAX_CARE_TEXT}
              value={circumstances}
              onChange={(e) => setCircumstances(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="care-care">Soins prodigués</Label>
            <Textarea
              id="care-care"
              required
              rows={2}
              maxLength={MAX_CARE_TEXT}
              value={care}
              onChange={(e) => setCare(e.target.value)}
            />
          </div>

          <CheckField checked={alert} onChange={setAlert}>
            Coup à la tête, saignement persistant ou état léthargique
          </CheckField>
          {alert && (
            <Alert variant="destructive">
              <AlertDescription>
                Appelle tout de suite le{' '}
                <a href="tel:15" className="font-semibold">
                  15
                </a>{' '}
                et la famille. La direction sera prévenue à l’enregistrement.{' '}
                <a href="/infirmary/guides" target="_blank" rel="noreferrer">
                  Voir les fiches réflexes
                </a>
              </AlertDescription>
            </Alert>
          )}

          <fieldset className="grid gap-2 sm:grid-cols-3">
            <legend className="sr-only">Appels et secours</legend>
            <CheckField checked={samuCalled} onChange={setSamuCalled}>
              SAMU appelé
            </CheckField>
            <CheckField checked={firefightersCame} onChange={setFirefightersCame}>
              Pompiers intervenus
            </CheckField>
            <CheckField checked={familyInformed} onChange={setFamilyInformed}>
              Famille prévenue
            </CheckField>
          </fieldset>

          <CheckField checked={medicated} onChange={setMedicated}>
            Médicament donné
          </CheckField>
          {medicated && (
            <div className="space-y-2 rounded-lg border p-3">
              <Label htmlFor="care-medication">Nom et dose du médicament</Label>
              <Input
                id="care-medication"
                required
                maxLength={MAX_MEDICATION_LENGTH}
                value={medication}
                onChange={(e) => setMedication(e.target.value)}
              />
              <CheckField checked={paiAndPrescription} onChange={setPaiAndPrescription}>
                PAI valide et ordonnance vérifiés
              </CheckField>
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending}>
              Enregistrer
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
