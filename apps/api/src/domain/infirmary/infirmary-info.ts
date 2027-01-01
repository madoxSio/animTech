import { type Result, fail, ok } from '../shared/result.js';

export const MAX_INFO_LENGTH = 200;

export interface InfirmaryInfo {
  readonly structureName: string;
  readonly manager: string;
  readonly deputy: string;
  readonly careTeam: string;
  readonly kitLocation: string;
}

export const EMPTY_INFO: InfirmaryInfo = {
  structureName: '',
  manager: '',
  deputy: '',
  careTeam: '',
  kitLocation: '',
};

export function createInfirmaryInfo(input: InfirmaryInfo): Result<InfirmaryInfo, 'TEXT_TOO_LONG'> {
  const info: InfirmaryInfo = {
    structureName: input.structureName.trim(),
    manager: input.manager.trim(),
    deputy: input.deputy.trim(),
    careTeam: input.careTeam.trim(),
    kitLocation: input.kitLocation.trim(),
  };
  if (Object.values(info).some((value: string) => value.length > MAX_INFO_LENGTH))
    return fail('TEXT_TOO_LONG');
  return ok(info);
}
