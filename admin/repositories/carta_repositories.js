// admin/repositories/carta_repositories.js
import { Op } from 'sequelize';
import { Category, Product } from '../models/index.js';

const showLogs = process.env.SHOW_DB_ERRORS === 'true' || process.env.NODE_ENV === 'development';

class CartaRepository {
  // ---------- LECTURA ----------

  async findCategoriesByVenue(venueId) {
    try {
      // SELECT * FROM categories WHERE venue_id = :venueId ORDER BY id
      return await Category.findAll({ where: { venue_id: venueId }, order: [['id', 'ASC']] });
    } catch (error) {
      if (showLogs) console.error('🔥 [CartaRepo.findCategoriesByVenue] Error:', error);
      throw error;
    }
  }

  async findProductsByVenue(venueId) {
    try {
      // SELECT p.* FROM products p JOIN categories c ON c.id = p.category_id
      // WHERE c.venue_id = :venueId ORDER BY p.id
      return await Product.findAll({
        include: [{ model: Category, as: 'category', attributes: [], where: { venue_id: venueId }, required: true }],
        order: [['id', 'ASC']],
      });
    } catch (error) {
      if (showLogs) console.error('🔥 [CartaRepo.findProductsByVenue] Error:', error);
      throw error;
    }
  }

  // ---------- PRODUCTOS ----------

  /**
   * Retira (deleted_at = ahora) o repone (deleted_at = NULL) un producto
   */
  async setRetirado(id, retirado) {
    try {
      const product = await Product.findByPk(id);
      if (!product) return null;
      return await product.update({ deleted_at: retirado ? new Date() : null });
    } catch (error) {
      if (showLogs) console.error(`🔥 [CartaRepo.setRetirado] Error (id: ${id}):`, error);
      throw error;
    }
  }

  async deleteProduct(id) {
    try {
      const product = await Product.findByPk(id);
      if (!product) return null;
      await product.destroy(); // DELETE FROM products WHERE id = :id
      return true;
    } catch (error) {
      if (showLogs) console.error(`🔥 [CartaRepo.deleteProduct] Error (id: ${id}):`, error);
      throw error;
    }
  }

  // ---------- PRODUCTOS: crear, editar, disponibilidad ----------

  async findProductById(id) {
    return await Product.findByPk(id);
  }

  async createProduct(data) {
    try {
      return await Product.create(data);
    } catch (error) {
      if (showLogs) console.error('🔥 [CartaRepo.createProduct] Error:', error);
      throw error;
    }
  }

  async updateProduct(id, data) {
    try {
      const product = await Product.findByPk(id);
      if (!product) return null;
      return await product.update(data);
    } catch (error) {
      if (showLogs) console.error(`🔥 [CartaRepo.updateProduct] Error (id: ${id}):`, error);
      throw error;
    }
  }

  /**
   * Todos los productos AGOTADOS (y no retirados) de un local vuelven a Disponible
   */
  async restablecerDisponibilidad(venueId) {
    try {
      const categories = await Category.findAll({ where: { venue_id: venueId }, attributes: ['id'] });
      const ids = categories.map((c) => c.id);
      // UPDATE products SET availability_id = 1, sold_out_date = NULL
      // WHERE availability_id = 2 AND deleted_at IS NULL AND category_id IN (:ids)
      const [total] = await Product.update(
        { availability_id: 1, sold_out_date: null },
        { where: { availability_id: 2, deleted_at: null, category_id: { [Op.in]: ids } } }
      );
      return total;
    } catch (error) {
      if (showLogs) console.error('🔥 [CartaRepo.restablecerDisponibilidad] Error:', error);
      throw error;
    }
  }

  // ---------- CATEGORÍAS ----------

  async findCategoryById(id) {
    return await Category.findByPk(id);
  }

  async findCategoryByName(venueId, name) {
    // comparación sin distinguir mayúsculas
    return await Category.findOne({ where: { venue_id: venueId, name: { [Op.iLike]: name } } });
  }

  async countProductsByCategory(categoryId) {
    return await Product.count({ where: { category_id: categoryId } });
  }

  async createCategory(data) {
    try {
      return await Category.create(data);
    } catch (error) {
      if (showLogs) console.error('🔥 [CartaRepo.createCategory] Error:', error);
      throw error;
    }
  }

  async updateCategory(id, data) {
    try {
      const category = await Category.findByPk(id);
      if (!category) return null;
      return await category.update(data);
    } catch (error) {
      if (showLogs) console.error(`🔥 [CartaRepo.updateCategory] Error (id: ${id}):`, error);
      throw error;
    }
  }

  async deleteCategory(id) {
    try {
      const category = await Category.findByPk(id);
      if (!category) return null;
      await category.destroy();
      return true;
    } catch (error) {
      if (showLogs) console.error(`🔥 [CartaRepo.deleteCategory] Error (id: ${id}):`, error);
      throw error;
    }
  }
}

export default new CartaRepository();
