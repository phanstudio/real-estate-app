// Analytics collection is not implemented by the shared API. Do not send legacy events.
export function trackPropertyImpression(_propertyId: string, _source = "feed"): void {}
export function trackPropertyClick(_propertyId: string, _source = "feed"): void {}
