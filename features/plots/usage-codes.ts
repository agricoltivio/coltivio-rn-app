import { TFunction } from "i18next";

export const usageCodes = [
  501, 502, 504, 505, 506, 507, 508, 510, 511, 512, 513, 514, 515, 516, 519,
  520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 531, 534, 536, 537, 538,
  539, 540, 541, 543, 544, 545, 546, 548, 551, 552, 553, 554, 556, 557, 559,
  566, 567, 568, 569, 570, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581,
  591, 592, 594, 595, 597, 598, 601, 602, 611, 612, 613, 616, 617, 618, 621,
  622, 623, 625, 631, 632, 635, 660, 693, 694, 697, 698, 701, 702, 703, 704,
  705, 706, 707, 708, 709, 710, 711, 712, 713, 714, 717, 718, 719, 720, 721,
  722, 723, 724, 725, 730, 731, 735, 797, 798, 801, 802, 803, 804, 807, 808,
  810, 811, 812, 813, 814, 830, 847, 848, 849, 851, 852, 857, 858, 897, 898,
  901, 902, 903, 904, 905, 906, 907, 908, 909, 911, 921, 922, 923, 924, 926,
  927, 928, 930, 933, 935, 936, 950, 951, 998,
] as const;

export type UsageCode = (typeof usageCodes)[number];

export function getUsageCodeSelectData(
  t: TFunction,
): { value: string; label: string }[] {
  return usageCodes.map((code) => ({
    value: code.toString(),
    label: `${t(`plots.usage_codes.${code}`)} (${code})`,
  }));
}

export function isUsageCode(value: number): value is UsageCode {
  return usageCodes.some((code) => code === value);
}

// Hint under the usage code override of a crop rotation: empty uses the crop's default usage code
export function rotationUsageHint(
  t: TFunction,
  cropDefaultUsage: number | null | undefined,
): string {
  if (cropDefaultUsage == null) {
    return t("crop_rotations.usage_hint_no_crop_default");
  }
  const usageName = isUsageCode(cropDefaultUsage)
    ? t(`plots.usage_codes.${cropDefaultUsage}`)
    : String(cropDefaultUsage);
  return t("crop_rotations.usage_hint_crop_default", {
    usage: `${usageName} (${cropDefaultUsage})`,
  });
}
