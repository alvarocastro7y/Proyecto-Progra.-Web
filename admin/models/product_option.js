// admin/models/product_option.js
import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const ProductOption = sequelize.define('ProductOption', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  option_group_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(40), allowNull: false },
  extra_price: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 }, // llega como string
}, {
  tableName: 'product_options',
  timestamps: false,
});

export default ProductOption;
