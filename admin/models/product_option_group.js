// admin/models/product_option_group.js
import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const ProductOptionGroup = sequelize.define('ProductOptionGroup', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  product_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(40), allowNull: false },
  selection_type: { type: DataTypes.STRING(10), allowNull: false }, // 'single' | 'multiple'
  is_required: { type: DataTypes.BOOLEAN, defaultValue: false },
  max_choices: { type: DataTypes.INTEGER },
}, {
  tableName: 'product_option_groups',
  timestamps: false,
});

export default ProductOptionGroup;
