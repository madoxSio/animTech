export interface ActivitySummary {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  capacity: number;
  remainingPlaces: number;
  staffCount: number;
  status: 'open' | 'closed';
}
