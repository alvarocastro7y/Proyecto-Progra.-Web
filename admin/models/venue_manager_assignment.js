import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

// Una cuenta local puede gestionar varias sucursales sin cambiar al dueño original.
const VenueManagerAssignment = sequelize.define('VenueManagerAssignment', {
  user_id: { type: DataTypes.INTEGER, primaryKey: true },
  venue_id: { type: DataTypes.INTEGER, primaryKey: true },
}, { tableName: 'venue_manager_assignments', timestamps: false });

export default VenueManagerAssignment;
