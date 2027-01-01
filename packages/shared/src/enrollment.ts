export interface EnrolledChild {
  childId: string;
  age: number;
  enrolledAt: string;
}

export interface ActivityRoster {
  activityId: string;
  version: number;
  capacity: number;
  remainingPlaces: number;
  staffCount: number;
  status: 'open' | 'closed';
  enrolled: EnrolledChild[];
}

export interface ChildOption {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
}

export interface EnrollmentChange {
  roster: ActivityRoster;
  change: {
    type: 'enrolled' | 'unenrolled';
    childId: string;
    by: { id: string; displayName: string };
  };
}

export interface EnrollmentPayload {
  activityId: string;
  childId: string;
}

export interface EnrollmentCandidate extends ChildOption {
  refusal: string | null;
  conflictTitle: string | null;
}
