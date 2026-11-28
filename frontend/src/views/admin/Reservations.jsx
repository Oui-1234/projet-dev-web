import { useEffect, useState } from "react";
import apiFetch from "../../api";
import Button from "../../components/Button";
import DataTable from "../../components/DataTable";
import Pagination from "../../components/Pagination";
import ConfirmModal from "../../components/ConfirmModal";
import { RESERVATION_STATUS, formatDate } from "../../labels";

const ITEMS_PER_PAGE = 10;

export default function AdminReservations() {
    const [reservations, setReservations] = useState();
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [confirm, setConfirm] = useState(null);
    const [error, setError] = useState("");

    // Admin : le backend renvoie les reservations de TOUS les utilisateur
    useEffect(() => {
        const params = new URLSearchParams({ page, itemsPerPage: ITEMS_PER_PAGE, sort: "-createdAt" });
        if (status) params.set("status", status);

        apiFetch("/reservations?" + params)
            .then(response => response.json())
            .then(data => setReservations(data));
    }, [page, status]);

    function changeStatus(reservation, newStatus) {
        setError("");
        apiFetch("/reservations/" + reservation.id, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus })
        })
            .then(response => {
                if (!response.ok) throw new Error("Action impossible (erreur " + response.status + ")");
                return response.json();
            })
            .then(data => {
                // Le PATCH ne renvoie pas l'équipement ni le user : on garde ceux de la ligne
                setReservations((oldReservations) =>
                    oldReservations.map(item =>
                        item.id === data.id ? { ...item, status: data.status } : item
                    )
                );
            })
            .catch(error => setError(error.message))
            .finally(() => setConfirm(null));
    }

    function handleDelete(reservation) {
        apiFetch("/reservations/" + reservation.id, { method: "DELETE" })
            .then(response => {
                if (!response.ok) throw new Error("Suppression impossible");
                setReservations((oldReservations) =>
                    oldReservations.filter(item => item.id !== reservation.id)
                );
            })
            .catch(error => setError(error.message))
            .finally(() => setConfirm(null));
    }

    function handleFilter(event) {
        setStatus(event.currentTarget.value);
        setPage(1);
    }

    // Les boutons dépendent du statut actuel (meme transitions que le backend)
    function actions(row) {
        return <>
            {row.status === "pending" && <>
                <Button content="Accepter" onClick={() => changeStatus(row, "approved")} />
                <Button content="Refuser" onClick={() => setConfirm({
                    message: "Refuser cette réservation ?",
                    onConfirm: () => changeStatus(row, "rejected")
                })} />
            </>}
            {row.status === "approved" &&
                <Button content="Marquer rendue" onClick={() => changeStatus(row, "returned")} />}
            {["pending", "approved"].includes(row.status) &&
                <Button content="Annuler" onClick={() => setConfirm({
                    message: "Annuler cette réservation ?",
                    onConfirm: () => changeStatus(row, "cancelled")
                })} />}
            <Button content="Supprimer" className="danger" onClick={() => setConfirm({
                message: "Supprimer définitivement cette réservation ?",
                onConfirm: () => handleDelete(row)
            })} />
        </>
    }

    return <>
        <h2>Gestion des réservations</h2>

        <select value={status} onChange={handleFilter}>
            <option value="">Tous les statuts</option>
            {Object.entries(RESERVATION_STATUS).map(([value, label]) =>
                <option key={value} value={value}>{label}</option>
            )}
        </select>
        {error && <p className="error">{error}</p>}

        <DataTable
            columns={[
                { key: "User", label: "Utilisateur", render: (row) => row.User?.firstname || row.User?.email },
                { key: "Equipment", label: "Équipement", render: (row) => row.Equipment?.name },
                { key: "startDate", label: "Du", render: (row) => formatDate(row.startDate) },
                { key: "endDate", label: "Au", render: (row) => formatDate(row.endDate) },
                { key: "status", label: "Statut", render: (row) => RESERVATION_STATUS[row.status] },
                { key: "comment", label: "Commentaire" }
            ]}
            rows={reservations}
            actions={actions}
            emptyMessage="Aucune réservation"
        />
        <Pagination page={page} hasNext={reservations?.length === ITEMS_PER_PAGE} onPageChange={setPage} />

        <ConfirmModal
            message={confirm?.message}
            onConfirm={confirm?.onConfirm}
            onCancel={() => setConfirm(null)}
        />
    </>
}
