import { VenueReview, Diner } from '../models/index.js';

export const listByVenue = venueId => VenueReview.findAll({
  where: { venue_id: venueId },
  include: [{ model: Diner, as: 'diner', attributes: ['names', 'last_names'] }],
  order: [['created', 'DESC'], ['id', 'DESC']],
});
