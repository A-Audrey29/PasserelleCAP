import React, { useState, useEffect } from 'react';
import { NewOrganizationForm, EPCI } from '../../types/organization';
import { Input } from '../Common/Input';
import { Button } from '../Common/Button';
import { Select } from '../Common/Select';
import styles from './OrganizationForm.module.css';
import { useAuth } from '../../hooks/useAuth';

const initialFormData: NewOrganizationForm = {
  name: '',
  type: 'CS',
  epciId: '',
  addressLine1: '',
  postalCode: '',
  city: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
};

const OrganizationForm: React.FC = () => {
  const [formData, setFormData] = useState<NewOrganizationForm>(initialFormData);
  const [epcis, setEpcis] = useState<EPCI[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEpcisLoading, setIsEpcisLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { isAuthenticated } = useAuth(); // Use isAuthenticated to trigger fetch

  useEffect(() => {
    const fetchEpcis = async () => {
      setIsEpcisLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/epcis', {
          credentials: 'include', // Use cookie-based authentication
        });
        if (!response.ok) {
          throw new Error('Failed to fetch EPCIs');
        }
        const data: EPCI[] = await response.json();
        setEpcis(data);
        if (data.length > 0) {
          setFormData((prev: NewOrganizationForm) => ({ ...prev, epciId: data[0].id }));
        }
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement des EPCI');
      } finally {
        setIsEpcisLoading(false);
      }
    };

    if (isAuthenticated) { // Fetch only if authenticated
      fetchEpcis();
    }
  }, [isAuthenticated]); // Depend on isAuthenticated

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: NewOrganizationForm) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch('/api/admin/organizations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Use cookie-based authentication
        body: JSON.stringify(formData),
      });

      if (response.status === 409) {
        const errData = await response.json();
        throw new Error(errData.message || 'Nom ou email déjà utilisé.');
      }

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Erreur lors de la création de l\'organisation.');
      }

      setSuccessMessage('Organisation créée avec succès !');
      setFormData(initialFormData); // Reset form
    } catch (err: any) {
      setError(err.message || 'Une erreur inattendue est survenue.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.formContainer}>
      <h2>Créer une nouvelle structure administrative</h2>
      <form onSubmit={handleSubmit} className={styles.form}>
        {successMessage && <p className={styles.successMessage}>{successMessage}</p>}
        {error && <p className={styles.errorMessage}>{error}</p>}

        <Input
          label="Nom de la structure"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
        />
        <Select
          label="Type de structure"
          name="type"
          value={formData.type}
          onChange={handleChange}
          options={[
            { value: 'CS', label: 'Centre Social' },
            { value: 'EVS', label: 'Espace de Vie Sociale' },
          ]}
          required
        />
        <Select
          label="EPCI de rattachement"
          name="epciId"
          value={formData.epciId}
          onChange={handleChange}
          options={epcis.map((epci) => ({ value: epci.id, label: epci.name }))}
          disabled={isEpcisLoading || epcis.length === 0}
          required
        />
        {isEpcisLoading && <p>Chargement des EPCI...</p>}
        {epcis.length === 0 && !isEpcisLoading && <p>Aucun EPCI disponible. Veuillez en créer un.</p>}

        <Input
          label="Adresse (Ligne 1)"
          name="addressLine1"
          value={formData.addressLine1}
          onChange={handleChange}
          required
        />
        <Input
          label="Code Postal"
          name="postalCode"
          value={formData.postalCode}
          onChange={handleChange}
          required
        />
        <Input
          label="Ville"
          name="city"
          value={formData.city}
          onChange={handleChange}
          required
        />
        <Input
          label="Nom du contact"
          name="contactName"
          value={formData.contactName}
          onChange={handleChange}
        />
        <Input
          label="Email du contact"
          name="contactEmail"
          type="email"
          value={formData.contactEmail}
          onChange={handleChange}
        />
        <Input
          label="Téléphone du contact"
          name="contactPhone"
          type="tel"
          value={formData.contactPhone}
          onChange={handleChange}
        />

        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Création...' : 'Créer la structure'}
        </Button>
      </form>
    </div>
  );
};

export default OrganizationForm;
