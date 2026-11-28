// admin/models/product.js
import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(60),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  picture_url: {
    type: DataTypes.STRING(100),
  },
  prep_time_minutes: {
    type: DataTypes.INTEGER,
  },
  sold_out_date: {
    type: DataTypes.DATEONLY,
  },
  category_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  availability_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  deleted_at: {
    type: DataTypes.DATE,
  },
}, {
  tableName: 'products',
  timestamps: true,
  createdAt: 'created',
  updatedAt: 'updated',
});

export default Product;
