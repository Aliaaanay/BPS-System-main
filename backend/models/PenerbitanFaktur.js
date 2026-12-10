const { DataTypes, Op } = require('sequelize');
const db = require('../config/db');

const PenerbitanFaktur = db.define('PenerbitanFaktur', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    tanggal_terbit: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        validate: {
            isDate: { msg: 'Tanggal terbit tidak valid' }
        }
    },
    customer: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: 'Customer wajib diisi' }
        }
    },
    no_faktur: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: '',
        validate: {
            notEmpty: { msg: 'Nomor faktur wajib diisi' }
        }
    },
    item: DataTypes.STRING,
    no_po: DataTypes.STRING,
    qty: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Qty tidak boleh negatif' }
        }
    },
    harga: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Harga tidak boleh negatif' }
        }
    },
    total: {
        type: DataTypes.DOUBLE,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Total tidak boleh negatif' }
        }
    },
    tanggal_bayar: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        validate: {
            isDate: { msg: 'Tanggal bayar tidak valid' }
        }
    },
    jumlah_bayar: {
        type: DataTypes.DOUBLE,
        allowNull: true,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Jumlah bayar tidak boleh negatif' }
        }
    },
    sisa_tagihan: {
        type: DataTypes.DOUBLE,
        allowNull: true,
        defaultValue: 0,
        validate: {
            min: { args: [0], msg: 'Sisa tagihan tidak boleh negatif' }
        }
    }
    }, {
    tableName: 'tb_penerbitan_faktur',
    timestamps: false,
    hooks: {
        // generate no_faktur before validation so it satisfies notEmpty validation
        beforeValidate: async (penerbitan) => {
            console.log('[PenerbitanFaktur.beforeValidate] called for', penerbitan && penerbitan.customer);
            if (!penerbitan.no_faktur || penerbitan.no_faktur.trim() === '') {
                const date = penerbitan.tanggal_terbit ? new Date(penerbitan.tanggal_terbit) : new Date();
                const year = date.getFullYear().toString().slice(-2);
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const prefix = `PF-${year}${month}-`;

                const latest = await PenerbitanFaktur.findOne({
                    where: {
                        no_faktur: {
                            [Op.like]: `${prefix}%`
                        }
                    },
                    order: [['id', 'DESC']]
                });

                let sequence = 1;
                if (latest && latest.no_faktur) {
                    const parts = latest.no_faktur.split('-');
                    if (parts.length === 3) {
                        sequence = parseInt(parts[2], 10) + 1;
                    }
                }
                penerbitan.no_faktur = `${prefix}${sequence.toString().padStart(4, '0')}`;
            }
        }
    }
});

module.exports = PenerbitanFaktur;