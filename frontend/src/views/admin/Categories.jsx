import { useEffect, useState } from "react";
import apiFetch from "../../api";
import Button from "../../components/Button";
import DataTable from "../../components/DataTable";
import ConfirmModal from "../../components/ConfirmModal";
import { errorText } from "../../labels";

const DEFAULT_ITEM = {
    name: "",
    description: ""
};

export default function AdminCategories() {
    const [categories, setCategories] = useState();
    const [form, setForm] = useState(DEFAULT_ITEM);
    const [toDelete, setToDelete] = useState(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    // reload change apres chaque ajout / modification / suppression => la liste est rechargée
    useEffect(() => {
        apiFetch("/categories?sort=name")
            .then(response => response.json())
            .then(data => setCategories(data));
    }, [reload]);

    function handleChange(event) {
        const key = event.currentTarget.name;
        const value = event.currentTarget.value;

        setForm((oldValue) => ({
            ...oldValue,
            [key]: value
        }));
    }

    // Le même formulaire sert à ajouter (pas d'id) et a modifier (avec id)
    function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const isEdit = Boolean(form.id);
        apiFetch(isEdit ? "/categories/" + form.id : "/categories", {
            method: isEdit ? "PATCH" : "POST",
            body: JSON.stringify({ name: form.name, description: form.description })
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
        apiFetch("/categories/" + toDelete.id, { method: "DELETE" })
            .then(response => {
                if (!response.ok) throw new Error("Suppression impossible");
                setReload((value) => value + 1);
            })
            .catch(error => setError(error.message))
            .finally(() => setToDelete(null));
    }

    return <>
        <h2>Catégories</h2>

        <form onSubmit={handleSubmit}>
            <h3>{form.id ? "Modifier la catégorie" : "Nouvelle catégorie"}</h3>
            <input name="name" placeholder="Nom" required value={form.name} onChange={handleChange} />
            <textarea name="description" placeholder="Description"
                value={form.description || ""} onChange={handleChange}></textarea>
            {error && <p className="error">{error}</p>}
            <Button content={form.id ? "Enregistrer" : "Ajouter"} />
            {form.id &&
                <Button type="button" content="Annuler" onClick={() => setForm(DEFAULT_ITEM)} />}
        </form>

        <DataTable
            columns={[
                { key: "name", label: "Nom" },
                { key: "description", label: "Description" }
            ]}
            rows={categories}
            actions={(row) => <>
                <Button content="Modifier" onClick={() => setForm({ ...row })} />
                <Button content="Supprimer" className="danger" onClick={() => setToDelete(row)} />
            </>}
            emptyMessage="Aucune catégorie"
        />

        <ConfirmModal
            message={toDelete &&
                `Supprimer la catégorie "${toDelete.name}" ? Ses équipements n'auront plus de catégorie.`}
            onConfirm={handleDelete}
            onCancel={() => setToDelete(null)}
        />
    </>
}
