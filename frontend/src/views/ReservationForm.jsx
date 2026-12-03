import { useState } from "react";
import apiFetch from "../api";
import Button from "../components/Button";
import { errorText } from "../labels";

const DEFAULT_ITEM = {
    startDate: "",
    endDate: "",
    comment: ""
};

// Formulaire de reservation d'UN équipement (affiché sous le catalogue)
export default function ReservationForm({ equipment, onDone, onCancel }) {
    const [item, setItem] = useState(DEFAULT_ITEM);
    const [error, setError] = useState("");
    const today = new Date().toISOString().slice(0, 10);

    function handleChange(event) {
        const key = event.currentTarget.name;
        const value = event.currentTarget.value;

        setItem((oldValue) => ({
            ...oldValue,
            [key]: value
        }));
    }

    function handleSubmit(event) {
        event.preventDefault();
        setError("");

        apiFetch("/reservations", {
            method: "POST",
            body: JSON.stringify({ ...item, equipmentId: equipment.id })
        })
            .then(async response => {
                if (response.status === 409) {
                    throw new Error("Déjà réservé sur ces dates, choisissez d'autres dates");
                }
                if (response.status === 422) throw new Error(errorText(await response.json()));
                if (!response.ok) throw new Error("Erreur serveur, réessayez plus tard");
                setItem(DEFAULT_ITEM);
                onDone();
            })
            .catch(error => setError(error.message));
    }

    return <form onSubmit={handleSubmit}>
        <h3>Réserver : {equipment.name}</h3>
        <label>
            Du <input type="date" name="startDate" required min={today}
                value={item.startDate} onChange={handleChange} />
        </label>
        <label>
            Au <input type="date" name="endDate" required min={item.startDate || today}
                value={item.endDate} onChange={handleChange} />
        </label>
        <textarea name="comment" placeholder="Commentaire (optionnel)"
            value={item.comment} onChange={handleChange}></textarea>
        {error && <p className="error">{error}</p>}
        <Button content="Envoyer la demande" />
        <Button type="button" content="Fermer" onClick={onCancel} />
    </form>
}
