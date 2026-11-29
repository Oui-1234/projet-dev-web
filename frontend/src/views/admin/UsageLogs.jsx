import { useEffect, useState } from "react";
import apiFetch from "../../api";
import Button from "../../components/Button";
import DataTable from "../../components/DataTable";
import Pagination from "../../components/Pagination";
import ConfirmModal from "../../components/ConfirmModal";
import { USAGE_TYPES, formatDate, errorText } from "../../labels";

const ITEMS_PER_PAGE = 10;

const DEFAULT_ITEM = {
    equipmentId: "",
    type: "checkout",
    notes: ""
};

export default function AdminUsageLogs() {
    const [logs, setLogs] = useState();
    const [equipments, setEquipments] = useState([]);
    const [page, setPage] = useState(1);
    const [form, setForm] = useState(DEFAULT_ITEM);
    const [toDelete, setToDelete] = useState(null);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);

    // Tous les equipement (sans pagination) pour la liste deroulante
    useEffect(() => {
        apiFetch("/equipments?sort=name")
            .then(response => response.json())
            .then(data => setEquipments(data));
    }, []);

    useEffect(() => {
        apiFetch(`/usage-logs?page=${page}&itemsPerPage=${ITEMS_PER_PAGE}&sort=-date`)
            .then(response => response.json())
            .then(data => setLogs(data));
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

        apiFetch("/usage-logs", {
            method: "POST",
            body: JSON.stringify({ ...form, equipmentId: form.equipmentId || null })
        })
            .then(async response => {
                if (response.status === 422) throw new Error(errorText(await response.json()));
                if (!response.ok) throw new Error("Erreur serveur");
                setForm(DEFAULT_ITEM);
                setPage(1);
                setReload((value) => value + 1);
            })
            .catch(error => setError(error.message));
    }

    function handleDelete() {
        apiFetch("/usage-logs/" + toDelete.id, { method: "DELETE" })
            .then(response => {
                if (!response.ok) throw new Error("Suppression impossible");
                setReload((value) => value + 1);
            })
            .catch(error => setError(error.message))
            .finally(() => setToDelete(null));
    }

    return <>
        <h2>Historique d&apos;usage</h2>

        <form onSubmit={handleSubmit}>
            <h3>Nouvel événement</h3>
            <select name="equipmentId" required value={form.equipmentId} onChange={handleChange}>
                <option value="">Choisir un équipement</option>
                {equipments.map(equipment =>
                    <option key={equipment.id} value={equipment.id}>{equipment.name}</option>
                )}
            </select>
            <select name="type" value={form.type} onChange={handleChange}>
                {Object.entries(USAGE_TYPES).map(([value, label]) =>
                    <option key={value} value={value}>{label}</option>
                )}
            </select>
            <textarea name="notes" placeholder="Notes" value={form.notes} onChange={handleChange}></textarea>
            {error && <p className="error">{error}</p>}
            <Button content="Ajouter" />
        </form>

        <DataTable
            columns={[
                { key: "date", label: "Date", render: (row) => formatDate(row.date) },
                { key: "type", label: "Type", render: (row) => USAGE_TYPES[row.type] },
                { key: "Equipment", label: "Équipement", render: (row) => row.Equipment?.name },
                { key: "User", label: "Par", render: (row) => row.User?.firstname || row.User?.email },
                { key: "notes", label: "Notes" }
            ]}
            rows={logs}
            actions={(row) =>
                <Button content="Supprimer" className="danger" onClick={() => setToDelete(row)} />
            }
            emptyMessage="Aucun événement"
        />
        <Pagination page={page} hasNext={logs?.length === ITEMS_PER_PAGE} onPageChange={setPage} />

        <ConfirmModal
            message={toDelete && "Supprimer cet événement de l'historique ?"}
            onConfirm={handleDelete}
            onCancel={() => setToDelete(null)}
        />
    </>
}
