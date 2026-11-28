// admin/models/index.js
// Aquí se registran las relaciones entre modelos (los JOIN).
import Category from './category.js';
import Product from './product.js';
import ProductAvailability from './product_availability.js';
import ProductOptionGroup from './product_option_group.js';
import ProductOption from './product_option.js';
import Venue from './venue.js';
import VenuePhoto from './venue_photo.js';
import VenueSchedule from './venue_schedule.js';
import VenueStatus from './venue_status.js';
import CampusSite from './campus_site.js';

// Una categoría tiene muchos productos
Category.hasMany(Product, { foreignKey: 'category_id', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

// Una disponibilidad (Disponible / Agotado) tiene muchos productos
ProductAvailability.hasMany(Product, { foreignKey: 'availability_id', as: 'products' });
Product.belongsTo(ProductAvailability, { foreignKey: 'availability_id', as: 'availability' });

// Un producto tiene grupos de opciones y cada grupo tiene alternativas
Product.hasMany(ProductOptionGroup, { foreignKey: 'product_id', as: 'groups' });
ProductOptionGroup.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });
ProductOptionGroup.hasMany(ProductOption, { foreignKey: 'option_group_id', as: 'options' });
ProductOption.belongsTo(ProductOptionGroup, { foreignKey: 'option_group_id', as: 'group' });

export { Category, Product, ProductAvailability, ProductOptionGroup, ProductOption };

Venue.hasMany(VenuePhoto, { foreignKey: 'venue_id', as: 'photos' });
VenuePhoto.belongsTo(Venue, { foreignKey: 'venue_id', as: 'venue' });
Venue.hasMany(VenueSchedule, { foreignKey: 'venue_id', as: 'schedules' });
VenueSchedule.belongsTo(Venue, { foreignKey: 'venue_id', as: 'venue' });
Venue.belongsTo(VenueStatus, { foreignKey: 'venue_status_id', as: 'status' });
VenueStatus.hasMany(Venue, { foreignKey: 'venue_status_id', as: 'venues' });
Venue.belongsTo(CampusSite, { foreignKey: 'campus_site_id', as: 'campus_site' });
CampusSite.hasMany(Venue, { foreignKey: 'campus_site_id', as: 'venues' });
Venue.hasMany(Category, { foreignKey: 'venue_id', as: 'categories' });
Category.belongsTo(Venue, { foreignKey: 'venue_id', as: 'venue' });

export { Venue, VenuePhoto, VenueSchedule, VenueStatus, CampusSite };

import Diner from './diner.js';
import VenueReview from './venue_review.js';
Venue.hasMany(VenueReview, { foreignKey: 'venue_id', as: 'reviews' });
VenueReview.belongsTo(Venue, { foreignKey: 'venue_id', as: 'venue' });
Diner.hasMany(VenueReview, { foreignKey: 'diner_id', as: 'venueReviews' });
VenueReview.belongsTo(Diner, { foreignKey: 'diner_id', as: 'diner' });
export { Diner, VenueReview };
