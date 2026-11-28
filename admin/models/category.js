// admin/models/category.js
import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Category = sequelize.define('Category', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  venue_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(40),
    allowNull: false,
  },
}, {
  tableName: 'categories',
  timestamps: false,
});

export default Category;
