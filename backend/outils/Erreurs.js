export const validationErrorNames = [
    "SequelizeValidationError",
    "SequelizeUniqueConstraintError",
    "SequelizeForeignKeyConstraintError"];

export default function formatErrors(error) {
    const errors = {};
    if (error.name === "SequelizeForeignKeyConstraintError") {
        const match = error.parent.detail.match(/Key \((.+)\)=/);
        const field = match ? match[1] : "id";
        errors[field] = [`${field} n'existe pas`];
        return errors;
    }
    for (const item of error.errors) {
        const key = item.path;
        if (!errors[key]) errors[key] = [];
        const isUnique = error.name === "SequelizeUniqueConstraintError";
        errors[key].push(isUnique ? "Cette valeur est déjà utilisée" : item.message);
    }
    return errors;
}