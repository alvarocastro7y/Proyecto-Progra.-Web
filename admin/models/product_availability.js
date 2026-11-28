// admin/models/product_availability.js
import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const ProductAvailability = sequelize.define('ProductAvailability', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(30),
    allowNull: false,
  },
}, {
  tableName: 'product_availabilities',
  timestamps: false,
});

export default ProductAvailability;