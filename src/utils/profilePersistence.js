export function getProfileSavePayloadAttempts(data) {
  const normalizeText = (value) => (typeof value === 'string' ? value.trim() : value);
  const socialLinks = data.social_links && typeof data.social_links === 'object'
    ? Object.fromEntries(
        Object.entries(data.social_links)
          .filter(([, value]) => typeof value === 'string' && value.trim())
          .map(([key, value]) => [key, value.trim()])
      )
    : null;

  const basePayload = {
    id: data.id,
    email: data.email,
    username: data.username,
    avatar_url: normalizeText(data.avatar_url) || null,
    bio: normalizeText(data.bio) || null,
  };

  const contactPayload = {
    ...basePayload,
    website: normalizeText(data.website) || null,
    location: normalizeText(data.location) || null,
    phone: normalizeText(data.phone) || null,
    social_links: socialLinks,
  };

  const fallbackPayload = {
    ...basePayload,
    website: normalizeText(data.website) || null,
    location: normalizeText(data.location) || null,
    phone: normalizeText(data.phone) || null,
  };

  return [contactPayload, fallbackPayload];
}
