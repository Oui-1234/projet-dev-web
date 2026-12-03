import { useEffect, useState } from "react";
import apiFetch from "../api";
import Button from "../components/Button";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import ConfirmModal from "../components/ConfirmModal";
import { RESERVATION_STATUS, formatDate } from "../labels";

const ITEMS_PER_PAGE = 5;

// user = l'utilisateur connecté (passé par App : <View user={user} />)
export default function MyReservations({ user }) {
    const [reservations, setReservations] = useState();
    const [page, setPage] = useState(1);
    const [toCancel, setToCancel] = useState(null);
    const [error, setError] = useState("");

    // userId : un admin reçoit TOUTES les réservations, on ne garde donc que les siennes.
    // Pour un user, le backend force déjà son propre id (sécurité), le filtre ne change rien.
    useEffect(() => {
        apiFetch(`/reservations?page=${page}&itemsPerPage=${ITEMS_PER_PAGE}&sort=-startDate&userId=${user.id}`)
            .then(response => response.json())
            .then(data => setReservations(data));
    }, [page, user.id]);

    function handleCancel() {
        apiFetch("/reservations/" + toCancel.id, {
            method: "PATCH",
            body: JSON.stringify({ status: "cancelled" })
        })
            .then(response => {
                if (!response.ok) throw new Error("Impossible d'annuler cette réservation");
                return response.json();
            })
            .then(data => {
                // On met a jour seulement le statut de la ligne annulée
                setReservations((oldReservations) =>
                    oldReservations.map(reservation =>
                        reservation.id === data.id ? { ...reservation, status: data.status } : reservation
                    )
                );
            })
            .catch(error => setError(error.message))
            .finally(() => setToCancel(null));
    }

    return <>
        <h2>Mes réservations</h2>
        {error && <p className="error">{error}</p>}

        <DataTable
            columns={[
                { key: "Equipment", label: "Équipement", render: (row) => row.Equipment?.name },
                { key: "startDate", label: "Du", render: (row) => formatDate(row.startDate) },
                { key: "endDate", label: "Au", render: (row) => formatDate(row.endDate) },
                { key: "status", label: "Statut", render: (row) => RESERVATION_STATUS[row.status] },
                { key: "comment", label: "Commentaire" }
            ]}
            rows={reservations}
            actions={(row) => ["pending", "approved"].includes(row.status) &&
                <Button content="Annuler" onClick={() => setToCancel(row)} />
            }
            emptyMessage="Vous n'avez aucune réservation"
        />
        <Pagination page={page} hasNext={reservations?.length === ITEMS_PER_PAGE} onPageChange={setPage} />

        <ConfirmModal
            message={toCancel && `Annuler la réservation de ${toCancel.Equipment?.name} ?`}
            onConfirm={handleCancel}
            onCancel={() => setToCancel(null)}
        />
    </>
}
