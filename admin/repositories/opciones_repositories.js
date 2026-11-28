// admin/repositories/opciones_repositories.js
import sequelize from '../../configs/database.js';
import { ProductOptionGroup, ProductOption } from '../models/index.js';

const showLogs = process.env.SHOW_DB_ERRORS === 'true' || process.env.NODE_ENV === 'development';

const incluirOpciones = [{ model: ProductOption, as: 'options' }];
const ordenar = [['id', 'ASC'], [{ model: ProductOption, as: 'options' }, 'id', 'ASC']];

class OpcionesRepository {
  async findByProduct(productId) {
    try {
      // SELECT * FROM product_option_groups g LEFT JOIN product_options o ON o.option_group_id = g.id
      // WHERE g.product_id = :productId
      return await ProductOptionGroup.findAll({ where: { product_id: productId }, include: incluirOpciones, order: ordenar });
    } catch (error) {
      if (showLogs) console.error('🔥 [OpcionesRepo.findByProduct] Error:', error);
      throw error;
    }
  }

  async findById(id) {
    return await ProductOptionGroup.findByPk(id, { include: incluirOpciones, order: ordenar });
  }

  /**
   * Crea el grupo y sus alternativas en una sola transacción
   */
  async create(productId, data) {
    try {
      const id = await sequelize.transaction(async (t) => {
        const group = await ProductOptionGroup.create({
          product_id: productId,
          name: data.name,
          selection_type: data.selection_type,
          is_required: data.is_required,
          max_choices: data.max_choices,
        }, { transaction: t });

        await ProductOption.bulkCreate(
          data.options.map((o) => ({ option_group_id: group.id, name: o.name, extra_price: o.extra_price })),
          { transaction: t }
        );
        return group.id;
      });
      return await this.findById(id);
    } catch (error) {
      if (showLogs) console.error('🔥 [OpcionesRepo.create] Error:', error);
      throw error;
    }
  }

  /**
   * Actualiza el grupo y sincroniza sus alternativas (por nombre):
   * las que existen se actualizan, las nuevas se crean y las que ya no están se borran.
   */
  async update(id, data) {
    try {
      await sequelize.transaction(async (t) => {
        const group = await ProductOptionGroup.findByPk(id, { transaction: t });
        await group.update({
          name: data.name,
          selection_type: data.selection_type,
          is_required: data.is_required,
          max_choices: data.max_choices,
        }, { transaction: t });

        const existentes = await ProductOption.findAll({ where: { option_group_id: id }, transaction: t });
        const porNombre = new Map(existentes.map((o) => [o.name.toLowerCase(), o]));
        const vigentes = new Set();

        for (const alt of data.options) {
          const clave = alt.name.toLowerCase();
          vigentes.add(clave);
          const existente = porNombre.get(clave);
          if (existente) {
            await existente.update({ name: alt.name, extra_price: alt.extra_price }, { transaction: t });
          } else {
            await ProductOption.create({ option_group_id: id, name: alt.name, extra_price: alt.extra_price }, { transaction: t });
          }
        }
        for (const existente of existentes) {
          if (!vigentes.has(existente.name.toLowerCase())) await existente.destroy({ transaction: t });
        }
      });
      return await this.findById(id);
    } catch (error) {
      if (showLogs) console.error(`🔥 [OpcionesRepo.update] Error (id: ${id}):`, error);
      throw error;
    }
  }

  async delete(id) {
    try {
      const group = await ProductOptionGroup.findByPk(id);
      if (!group) return null;
      await group.destroy(); // las alternativas se borran en cascada
      return true;
    } catch (error) {
      if (showLogs) console.error(`🔥 [OpcionesRepo.delete] Error (id: ${id}):`, error);
      throw error;
    }
  }
}

export default new OpcionesRepository();
