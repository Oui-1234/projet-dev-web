import { Model, DataTypes } from "sequelize";
import connection from "./db.js";

class Category extends Model { }


Category.init({
    name: {
        type: DataTypes.STRING,
        unique: true,
        allowNull: false,
        validate: {
            notEmpty: {msg: "Le nom est obligatoire"}
        }
    },
    description: DataTypes.TEXT
}, {
    sequelize: connection
});



export default Category;

