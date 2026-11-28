import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const VenueReview = sequelize.define('VenueReview', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.INTEGER, allowNull: false },
  diner_id: { type: DataTypes.INTEGER, allowNull: false },
  venue_id: { type: DataTypes.INTEGER, allowNull: false },
  score: { type: DataTypes.INTEGER, allowNull: false },
  comment: DataTypes.TEXT,
}, { tableName: 'venue_reviews', timestamps: true, createdAt: 'created', updatedAt: 'updated' });

export default VenueReview;
