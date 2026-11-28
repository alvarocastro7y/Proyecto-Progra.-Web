import * as venueService from './venue_services.js';
import * as repo from '../repositories/resenas_repositories.js';

export const listByVenue = async id => {
  await venueService.find(id);
  const reviews = await repo.listByVenue(id);
  const items = reviews.map(review => ({
    id: review.id,
    score: review.score,
    comment: review.comment || '',
    diner: `${review.diner?.names || ''} ${review.diner?.last_names || ''}`.trim(),
    created: review.created,
  }));
  return {
    total: items.length,
    promedio: items.length ? Math.round(items.reduce((sum, item) => sum + item.score, 0) * 10 / items.length) / 10 : null,
    resenas: items,
  };
};
