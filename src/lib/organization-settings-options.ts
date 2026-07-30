import type { SearchableSelectOption } from "@/components/shared/searchable-select";

function formatTimezoneLabel(timezone: string): string {
  return timezone.replace(/_/g, " ");
}

export function getTimezoneOptions(): SearchableSelectOption[] {
  const timezones =
    typeof Intl !== "undefined" && "supportedValuesOf" in Intl
      ? Intl.supportedValuesOf("timeZone")
      : [
          "Asia/Kolkata",
          "Asia/Dubai",
          "Asia/Singapore",
          "Europe/London",
          "America/New_York",
          "America/Los_Angeles",
          "UTC",
        ];

  return timezones.map((timezone) => ({
    value: timezone,
    label: formatTimezoneLabel(timezone),
  }));
}

export function withTimezoneOption(
  options: SearchableSelectOption[],
  timezone: string
): SearchableSelectOption[] {
  if (!timezone || options.some((option) => option.value === timezone)) {
    return options;
  }

  return [
    { value: timezone, label: formatTimezoneLabel(timezone) },
    ...options,
  ];
}
