import { PROVINCES } from '../domain/rules/library';
import type { ProvinceCode } from '../domain/types';

export function Disclaimer({ province }: { province: ProvinceCode }) {
  return (
    <p className="disclaimer">
      This is not legal advice or food-safety certification. Results come from the rules library and may be out of date.
      Confirm with {PROVINCES[province].healthContact} before you sell.
    </p>
  );
}
