import { useEffect, useState } from "react";
import apiFetch from "../../api";
import Button from "../../components/Button";
import DataTable from "../../components/DataTable";
import Pagination from "../../components/Pagination";
import ConfirmModal from "../../components/ConfirmModal";
import { EQUIPMENT_STATUS, errorText } from "../../labels";

const ITEMS_PER_PAGE = 5;

const DEFAULT_ITEM = {
    name: "",
    description: "",
    status: "available",
    categoryId: ""
};

export default function AdminEquipments() {
    const [equipments, setEquipments] = useState();
    const [categories, setCategories] = useState([]);
    const [page, setPage] = useState(1);
    const [form, setForm] = useState(DEFAULT_ITEM);
    const [toDelete, setToDelete] = useState(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    useEffect(() => {
        apiFetch("/categories?sort=name")
            .then(response => response.json())
            .then(data => setCategories(data));
    }, []);

    useEffect(() => {
        apiFetch(`/equipments?page=${page}&itemsPerPage=${ITEMS_PER_PAGE}&sort=name`)
            .then(response => response.json())
            .then(data => setEquipments(data));
    }, [page, reload]);

    function handleChange(event) {
        const key = event.currentTarget.name;
        const value = event.currentTarget.value;

        setForm((oldValue) => ({
            ...oldValue,
            [key]: value
        }));
    }

    function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const isEdit = Boolean(form.id);
        apiFetch(isEdit ? "/equipments/" + form.id : "/equipments", {
            method: isEdit ? "PATCH" : "POST",
            body: JSON.stringify({
                name: form.name,
                description: form.description,
                status: form.status,
                categoryId: form.categoryId || null // "" (aucune categorie) => null
            })
        })
            .then(async response => {
                if (response.status === 422) throw new Error(errorText(await response.json()));
                if (!response.ok) throw new Error("Erreur serveur");
                setForm(DEFAULT_ITEM);
                setReload((value) => value + 1);
            })
            .catch(error => setError(error.message));
    }

    function handleDelete() {
        apiFetch("/equipments/" + toDelete.id, { method: "DELETE" })
            .then(response => {
                if (!response.ok) throw new Error("Suppression impossible");
                setReload((value) => value + 1);
            })
            .catch(error => setError(error.message))
            .finally(() => setToDelete(null));
    }

    return <>
        <h2>Équipements</h2>

        <form onSubmit={handleSubmit}>
            <h3>{form.id ? "Modifier l'équipement" : "Nouvel équipement"}</h3>
            <input name="name" placeholder="Nom" required value={form.name} onChange={handleChange} />
            <textarea name="description" placeholder="Description"
                value={form.description || ""} onChange={handleChange}></textarea>
            <select name="categoryId" value={form.categoryId || ""} onChange={handleChange}>
                <option value="">Sans catégorie</option>
                {categories.map(category =>
                    <option key={category.id} value={category.id}>{category.name}</option>
                )}
            </select>
            <select name="status" value={form.status} onChange={handleChange}>
                {Object.entries(EQUIPMENT_STATUS).map(([value, label]) =>
                    <option key={value} value={value}>{label}</option>
                )}
            </select>
            {error && <p className="error">{error}</p>}
            <Button content={form.id ? "Enregistrer" : "Ajouter"} />
            {form.id &&
                <Button type="button" content="Annuler" onClick={() => setForm(DEFAULT_ITEM)} />}
        </form>

        <DataTable
            columns={[
                { key: "name", label: "Nom" },
                { key: "Category", label: "Catégorie", render: (row) => row.Category?.name },
                { key: "status", label: "État", render: (row) => EQUIPMENT_STATUS[row.status] }
            ]}
            rows={equipments}
            actions={(row) => <>
                <Button content="Modifier" onClick={() => setForm({ ...row })} />
                <Button content="Supprimer" className="danger" onClick={() => setToDelete(row)} />
            </>}
            emptyMessage="Aucun équipement"
        />
        <Pagination page={page} hasNext={equipments?.length === ITEMS_PER_PAGE} onPageChange={setPage} />

        <ConfirmModal
            message={toDelete &&
                `Supprimer "${toDelete.name}" ? Ses réservations et son historique seront aussi supprimés.`}
            onConfirm={handleDelete}
            onCancel={() => setToDelete(null)}
        />
    </>
}
