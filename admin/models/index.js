// admin/models/index.js
// Aquí se registran las relaciones entre modelos (los JOIN).
import Category from './category.js';
import Product from './product.js';
import ProductAvailability from './product_availability.js';
import ProductOptionGroup from './product_option_group.js';
import ProductOption from './product_option.js';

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
