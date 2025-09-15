--
-- PostgreSQL database dump
--

\restrict mvfcPOe13LAZND3a2j1bTNG56UgirhTD3ELDL2pln3ZlzbOdK9N2vfXisDPrUq2

-- Dumped from database version 16.9 (84ade85)
-- Dumped by pg_dump version 17.6 (Postgres.app)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: fiche_state; Type: TYPE; Schema: public; Owner: neondb_owner
--

CREATE TYPE public.fiche_state AS ENUM (
    'DRAFT',
    'SUBMITTED_TO_CD',
    'SUBMITTED_TO_FEVES',
    'ASSIGNED_EVS',
    'ACCEPTED_EVS',
    'EVS_REJECTED',
    'NEEDS_INFO',
    'CONTRACT_SIGNED',
    'ACTIVITY_DONE',
    'FIELD_CHECK_SCHEDULED',
    'FIELD_CHECK_DONE',
    'CLOSED',
    'ARCHIVED'
);


ALTER TYPE public.fiche_state OWNER TO neondb_owner;

--
-- Name: org_type; Type: TYPE; Schema: public; Owner: neondb_owner
--

CREATE TYPE public.org_type AS ENUM (
    'EVS',
    'CS',
    'OTHER'
);


ALTER TYPE public.org_type OWNER TO neondb_owner;

--
-- Name: role; Type: TYPE; Schema: public; Owner: neondb_owner
--

CREATE TYPE public.role AS ENUM (
    'ADMIN',
    'SUIVI_PROJETS',
    'EMETTEUR',
    'RELATIONS_EVS',
    'EVS_CS',
    'CD'
);


ALTER TYPE public.role OWNER TO neondb_owner;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.audit_logs (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    actor_id character varying,
    action text NOT NULL,
    entity text NOT NULL,
    entity_id character varying NOT NULL,
    meta json,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.audit_logs OWNER TO neondb_owner;

--
-- Name: comments; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.comments (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    fiche_id character varying NOT NULL,
    author_id character varying NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.comments OWNER TO neondb_owner;

--
-- Name: epcis; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.epcis (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.epcis OWNER TO neondb_owner;

--
-- Name: fiche_navettes; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.fiche_navettes (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    ref text NOT NULL,
    state public.fiche_state DEFAULT 'DRAFT'::public.fiche_state NOT NULL,
    emitter_id character varying NOT NULL,
    assigned_org_id character varying,
    description text,
    referent_data json,
    family_detailed_data json,
    children_data json,
    workshop_propositions json,
    family_consent boolean DEFAULT false NOT NULL,
    contract_signed boolean DEFAULT false NOT NULL,
    advance_payment_sent boolean DEFAULT false NOT NULL,
    contract_verified_by character varying,
    contract_verified_at timestamp without time zone,
    activity_completed boolean DEFAULT false NOT NULL,
    activity_completed_by character varying,
    activity_completed_at timestamp without time zone,
    field_check_completed boolean DEFAULT false NOT NULL,
    field_check_completed_by character varying,
    field_check_completed_at timestamp without time zone,
    final_report_sent boolean DEFAULT false NOT NULL,
    remaining_payment_sent boolean DEFAULT false NOT NULL,
    final_verification_by character varying,
    final_verification_at timestamp without time zone,
    total_amount integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.fiche_navettes OWNER TO neondb_owner;

--
-- Name: organizations; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.organizations (
    org_id character varying DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    contact text,
    contact_name text,
    contact_email text,
    contact_phone text,
    epci text,
    epci_id character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.organizations OWNER TO neondb_owner;

--
-- Name: users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.users (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    first_name text NOT NULL,
    last_name text NOT NULL,
    role public.role NOT NULL,
    structure text,
    phone text,
    org_id character varying,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO neondb_owner;

--
-- Name: workshop_objectives; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.workshop_objectives (
    id character varying DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    "order" integer NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.workshop_objectives OWNER TO neondb_owner;

--
-- Name: workshops; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.workshops (
    id character varying NOT NULL,
    objective_id character varying NOT NULL,
    name text NOT NULL,
    description text
);


ALTER TABLE public.workshops OWNER TO neondb_owner;

--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.audit_logs (id, actor_id, action, entity, entity_id, meta, created_at) FROM stdin;
audit-1-1	emetteur-1	CREATE	FicheNavette	fiche-demo-1	{"state": "DRAFT", "description": "Création initiale de la fiche pour famille Martineau"}	2025-09-04 20:43:41.653668
audit-1-2	emetteur-1	UPDATE	FicheNavette	fiche-demo-1	{"state": "DRAFT", "field": "referent_data", "description": "Ajout des informations du référent"}	2025-09-04 20:43:41.653668
audit-1-3	emetteur-1	UPDATE	FicheNavette	fiche-demo-1	{"state": "DRAFT", "field": "family_detailed_data", "description": "Saisie des données familiales détaillées"}	2025-09-04 20:43:41.653668
audit-2-1	emetteur-1	CREATE	FicheNavette	fiche-demo-2	{"state": "DRAFT", "description": "Création fiche famille Céleste"}	2025-09-04 20:43:41.653668
audit-2-2	emetteur-1	UPDATE	FicheNavette	fiche-demo-2	{"state": "DRAFT", "field": "workshop_propositions", "description": "Ajout des propositions d'ateliers"}	2025-09-04 20:43:41.653668
audit-2-3	emetteur-1	UPDATE	FicheNavette	fiche-demo-2	{"state": "DRAFT", "field": "family_consent", "description": "Consentement famille obtenu"}	2025-09-04 20:43:41.653668
audit-2-4	emetteur-1	STATE_CHANGE	FicheNavette	fiche-demo-2	{"fromState": "DRAFT", "toState": "SUBMITTED_TO_CD", "description": "Soumission au Conseil Départemental"}	2025-09-04 20:43:41.653668
audit-2-5	cd-1	STATE_CHANGE	FicheNavette	fiche-demo-2	{"fromState": "SUBMITTED_TO_CD", "toState": "SUBMITTED_TO_FEVES", "description": "Validation CD et transmission à FEVES"}	2025-09-04 20:43:41.653668
audit-3-1	emetteur-1	CREATE	FicheNavette	fiche-demo-3	{"state": "DRAFT", "description": "Création fiche famille Gourdin"}	2025-09-04 20:43:41.653668
audit-3-2	emetteur-1	STATE_CHANGE	FicheNavette	fiche-demo-3	{"fromState": "DRAFT", "toState": "SUBMITTED_TO_CD", "description": "Soumission après validation interne"}	2025-09-04 20:43:41.653668
audit-3-3	cd-1	STATE_CHANGE	FicheNavette	fiche-demo-3	{"fromState": "SUBMITTED_TO_CD", "toState": "SUBMITTED_TO_FEVES", "description": "Validation et transmission FEVES"}	2025-09-04 20:43:41.653668
audit-3-4	suivi-1	STATE_CHANGE	FicheNavette	fiche-demo-3	{"fromState": "SUBMITTED_TO_FEVES", "toState": "ASSIGNED_EVS", "description": "Attribution à EVS Basse-Terre"}	2025-09-04 20:43:41.653668
audit-3-5	suivi-1	UPDATE	FicheNavette	fiche-demo-3	{"state": "ASSIGNED_EVS", "field": "assigned_org_id", "description": "Attribution organisation EVS Basse-Terre"}	2025-09-04 20:43:41.653668
audit-4-1	emetteur-1	CREATE	FicheNavette	fiche-demo-4	{"state": "DRAFT", "description": "Création fiche famille Bélénus nombreuse"}	2025-09-04 20:43:41.653668
audit-4-2	emetteur-1	STATE_CHANGE	FicheNavette	fiche-demo-4	{"fromState": "DRAFT", "toState": "SUBMITTED_TO_CD", "description": "Soumission dossier famille nombreuse"}	2025-09-04 20:43:41.653668
audit-4-3	cd-1	STATE_CHANGE	FicheNavette	fiche-demo-4	{"fromState": "SUBMITTED_TO_CD", "toState": "SUBMITTED_TO_FEVES", "description": "Validation prioritaire famille nombreuse"}	2025-09-04 20:43:41.653668
audit-4-4	suivi-1	STATE_CHANGE	FicheNavette	fiche-demo-4	{"fromState": "SUBMITTED_TO_FEVES", "toState": "ASSIGNED_EVS", "description": "Attribution CS Les Abymes"}	2025-09-04 20:43:41.653668
audit-4-5	evs-1	STATE_CHANGE	FicheNavette	fiche-demo-4	{"fromState": "ASSIGNED_EVS", "toState": "ACCEPTED_EVS", "description": "Acceptation prise en charge par CS"}	2025-09-04 20:43:41.653668
audit-4-6	evs-1	STATE_CHANGE	FicheNavette	fiche-demo-4	{"fromState": "ACCEPTED_EVS", "toState": "CONTRACT_SIGNED", "description": "Signature contrat d'accompagnement"}	2025-09-04 20:43:41.653668
audit-4-7	admin-1	UPDATE	FicheNavette	fiche-demo-4	{"state": "CONTRACT_SIGNED", "field": "advance_payment_sent", "description": "Versement acompte à l'organisme"}	2025-09-04 20:43:41.653668
audit-5-1	relations-1	CREATE	FicheNavette	fiche-demo-5	{"state": "DRAFT", "description": "Création fiche famille Moreau en réinsertion"}	2025-09-04 20:43:41.653668
audit-5-2	relations-1	STATE_CHANGE	FicheNavette	fiche-demo-5	{"fromState": "DRAFT", "toState": "SUBMITTED_TO_CD", "description": "Soumission urgente cas social"}	2025-09-04 20:43:41.653668
audit-5-3	cd-1	STATE_CHANGE	FicheNavette	fiche-demo-5	{"fromState": "SUBMITTED_TO_CD", "toState": "SUBMITTED_TO_FEVES", "description": "Traitement prioritaire"}	2025-09-04 20:43:41.653668
audit-5-4	suivi-1	STATE_CHANGE	FicheNavette	fiche-demo-5	{"fromState": "SUBMITTED_TO_FEVES", "toState": "ASSIGNED_EVS", "description": "Attribution EVS Pointe-à-Pitre"}	2025-09-04 20:43:41.653668
audit-5-5	evs-1	STATE_CHANGE	FicheNavette	fiche-demo-5	{"fromState": "ASSIGNED_EVS", "toState": "ACCEPTED_EVS", "description": "Acceptation rapide du dossier"}	2025-09-04 20:43:41.653668
audit-5-6	evs-1	STATE_CHANGE	FicheNavette	fiche-demo-5	{"fromState": "ACCEPTED_EVS", "toState": "CONTRACT_SIGNED", "description": "Signature contrat accompagnement"}	2025-09-04 20:43:41.653668
audit-5-7	admin-1	UPDATE	FicheNavette	fiche-demo-5	{"state": "CONTRACT_SIGNED", "field": "advance_payment_sent", "description": "Versement acompte"}	2025-09-04 20:43:41.653668
audit-5-8	evs-1	STATE_CHANGE	FicheNavette	fiche-demo-5	{"fromState": "CONTRACT_SIGNED", "toState": "ACTIVITY_DONE", "description": "Fin des activités d'accompagnement"}	2025-09-04 20:43:41.653668
audit-5-9	evs-1	UPDATE	FicheNavette	fiche-demo-5	{"state": "ACTIVITY_DONE", "field": "activity_completed", "description": "Confirmation fin activités"}	2025-09-04 20:43:41.653668
\.


--
-- Data for Name: comments; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.comments (id, fiche_id, author_id, content, created_at) FROM stdin;
\.


--
-- Data for Name: epcis; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.epcis (id, name, created_at) FROM stdin;
epci-basse-terre	Communauté d'Agglomération de Basse-Terre	2025-09-04 20:41:33.930802
epci-pointe-a-pitre	Communauté d'Agglomération de Pointe-à-Pitre	2025-09-04 20:41:33.930802
epci-marie-galante	Communauté de Communes de Marie-Galante	2025-09-04 20:41:33.930802
epci-nord-grande-terre	Communauté de Communes du Nord Grande-Terre	2025-09-04 20:41:33.930802
epci-sud-basse-terre	Communauté de Communes du Sud Basse-Terre	2025-09-04 20:41:33.930802
\.


--
-- Data for Name: fiche_navettes; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.fiche_navettes (id, ref, state, emitter_id, assigned_org_id, description, referent_data, family_detailed_data, children_data, workshop_propositions, family_consent, contract_signed, advance_payment_sent, contract_verified_by, contract_verified_at, activity_completed, activity_completed_by, activity_completed_at, field_check_completed, field_check_completed_by, field_check_completed_at, final_report_sent, remaining_payment_sent, final_verification_by, final_verification_at, total_amount, created_at, updated_at) FROM stdin;
fiche-demo-1	FN2024-001	DRAFT	emetteur-1	\N	Famille Martineau - Difficultés scolaires et sociales	{"name": "Sarah Dubois", "function": "Travailleuse sociale", "structure": "Centre Social Abymes", "phone": "0590 20 15 31", "email": "s.dubois@cs-abymes.org"}	{"parentName": "Sophie Martineau", "parentFirstName": "Sophie", "parentLastName": "Martineau", "address": "15 Rue des Flamboyants, 97139 Les Abymes", "phone": "0690 45 78 92", "email": "s.martineau@outlook.fr", "familyComposition": "Mère célibataire, 2 enfants", "socialSituation": "RSA, recherche emploi", "housingCondition": "Logement social T3", "mainDifficulties": ["Difficultés scolaires enfants", "Insertion professionnelle", "Gestion budgétaire"]}	[{"firstName": "Lucas", "lastName": "Martineau", "birthDate": "2010-03-15", "age": 14, "schoolLevel": "4ème", "school": "Collège Germaine Tillion", "difficulties": "Décrochage scolaire, difficultés en mathématiques"}, {"firstName": "Emma", "lastName": "Martineau", "birthDate": "2015-09-22", "age": 8, "schoolLevel": "CE2", "school": "École primaire Saint-John Perse", "difficulties": "Timidité excessive, retard en lecture"}]	{"obj-1": {"priority": "Haute", "justification": "Besoin d'accompagnement parental pour gérer les difficultés comportementales", "proposedWorkshops": ["obj1-001", "obj1-003"]}, "obj-2": {"priority": "Très haute", "justification": "Décrochage scolaire urgent à traiter", "proposedWorkshops": ["obj2-001", "obj2-002"]}, "obj-6": {"priority": "Moyenne", "justification": "Difficultés de gestion budgétaire liées au RSA", "proposedWorkshops": ["obj6-001"]}}	f	f	f	\N	\N	f	\N	\N	f	\N	\N	f	f	\N	\N	1200	2025-09-04 20:43:02.313683	2025-09-04 20:43:02.313683
fiche-demo-2	FN2024-002	SUBMITTED_TO_FEVES	emetteur-1	\N	Famille Céleste - Accompagnement insertion professionnelle	{"name": "Marc Clément", "function": "Conseiller insertion", "structure": "EVS Pointe-à-Pitre", "phone": "0590 82 13 46", "email": "m.clement@evs-pap.org"}	{"parentName": "Patricia Céleste", "parentFirstName": "Patricia", "parentLastName": "Céleste", "address": "8 Résidence Bougainvillier, 97110 Pointe-à-Pitre", "phone": "0690 32 18 76", "email": "p.celeste@gmail.com", "familyComposition": "Famille monoparentale, 3 enfants", "socialSituation": "Chômage longue durée, allocataire CAF", "housingCondition": "Logement privé insalubre", "mainDifficulties": ["Chômage longue durée", "Logement précaire", "Isolement social"]}	[{"firstName": "Kevin", "lastName": "Céleste", "birthDate": "2008-07-10", "age": 16, "schoolLevel": "Seconde", "school": "Lycée Baimbridge", "difficulties": "Absentéisme scolaire"}, {"firstName": "Melissa", "lastName": "Céleste", "birthDate": "2012-12-05", "age": 11, "schoolLevel": "CM1", "school": "École Dubouchage", "difficulties": "Troubles de l'attention"}, {"firstName": "Jordan", "lastName": "Céleste", "birthDate": "2017-04-18", "age": 7, "schoolLevel": "CP", "school": "École Dubouchage", "difficulties": "Retard de langage"}]	{"obj-4": {"priority": "Très haute", "justification": "Chômage longue durée, besoin urgent d'insertion", "proposedWorkshops": ["obj4-001", "obj4-002"]}, "obj-5": {"priority": "Haute", "justification": "Logement insalubre, recherche de relogement", "proposedWorkshops": ["obj5-001"]}, "obj-2": {"priority": "Moyenne", "justification": "Accompagnement scolaire pour les 3 enfants", "proposedWorkshops": ["obj2-001", "obj2-002"]}}	t	f	f	\N	\N	f	\N	\N	f	\N	\N	f	f	\N	\N	1800	2025-09-04 20:43:02.313683	2025-09-04 20:43:02.313683
fiche-demo-3	FN2024-003	ASSIGNED_EVS	emetteur-1	org-evs-basse-terre	Famille Gourdin - Problématiques santé et parentalité	{"name": "Lucie Moreau", "function": "Coordinatrice famille", "structure": "EVS Marie-Galante", "phone": "0590 97 85 43", "email": "l.moreau@evs-marie-galante.org"}	{"parentName": "Martine Gourdin", "parentFirstName": "Martine", "parentLastName": "Gourdin", "address": "12 Rue de la République, 97112 Grand-Bourg", "phone": "0690 28 65 42", "email": "martine.gourdin@wanadoo.fr", "familyComposition": "Couple avec 2 enfants", "socialSituation": "Conjoint invalide, prestations AAH", "housingCondition": "Maison individuelle, adaptations nécessaires", "mainDifficulties": ["Handicap conjoint", "Épuisement parental", "Accès aux soins"]}	[{"firstName": "Anaïs", "lastName": "Gourdin", "birthDate": "2009-11-28", "age": 14, "schoolLevel": "3ème", "school": "Collège Nestor de Kermadec", "difficulties": "Anxiété scolaire liée à la situation familiale"}, {"firstName": "Thomas", "lastName": "Gourdin", "birthDate": "2013-06-14", "age": 11, "schoolLevel": "CM2", "school": "École Bourg de Marie-Galante", "difficulties": "Troubles du comportement"}]	{"obj-1": {"priority": "Très haute", "justification": "Épuisement parental lié au handicap du conjoint", "proposedWorkshops": ["obj1-001", "obj1-003"]}, "obj-3": {"priority": "Haute", "justification": "Difficultés d'accès aux soins sur l'île", "proposedWorkshops": ["obj3-001"]}, "obj-5": {"priority": "Moyenne", "justification": "Adaptations logement pour personne handicapée", "proposedWorkshops": ["obj5-002"]}}	t	f	f	\N	\N	f	\N	\N	f	\N	\N	f	f	\N	\N	1500	2025-09-04 20:43:02.313683	2025-09-04 20:43:02.313683
fiche-demo-4	FN2024-004	CONTRACT_SIGNED	emetteur-1	org-cs-1	Famille Bélénus - Accompagnement global famille nombreuse	{"name": "Sophie Leroy", "function": "Éducatrice spécialisée", "structure": "EVS Basse-Terre", "phone": "0590 81 45 68", "email": "s.leroy@evs-basse-terre.org"}	{"parentName": "Claude Bélénus", "parentFirstName": "Claude", "parentLastName": "Bélénus", "address": "22 Lotissement Belle Vue, 97190 Gosier", "phone": "0690 84 75 30", "email": "c.belenus@orange.fr", "familyComposition": "Couple marié, 4 enfants", "socialSituation": "Un parent en emploi, l'autre recherche", "housingCondition": "Logement social T5", "mainDifficulties": ["Famille nombreuse", "Un parent sans emploi", "Coordination éducative"]}	[{"firstName": "Océane", "lastName": "Bélénus", "birthDate": "2006-02-12", "age": 18, "schoolLevel": "Terminale", "school": "Lycée Baimbridge", "difficulties": "Orientation post-bac incertaine"}, {"firstName": "Dylan", "lastName": "Bélénus", "birthDate": "2009-09-07", "age": 15, "schoolLevel": "Seconde", "school": "Lycée Baimbridge", "difficulties": "Démotivation scolaire"}, {"firstName": "Chloé", "lastName": "Bélénus", "birthDate": "2012-01-25", "age": 12, "schoolLevel": "6ème", "school": "Collège Germaine Tillion", "difficulties": "Excellente élève, pas de difficultés"}, {"firstName": "Nathan", "lastName": "Bélénus", "birthDate": "2016-05-30", "age": 8, "schoolLevel": "CE1", "school": "École Amédée Fengarol", "difficulties": "Hyperactivité"}]	{"obj-2": {"priority": "Haute", "justification": "Accompagnement orientation et soutien scolaire", "proposedWorkshops": ["obj2-002", "obj2-003"]}, "obj-4": {"priority": "Haute", "justification": "Recherche emploi pour le conjoint", "proposedWorkshops": ["obj4-001"]}, "obj-1": {"priority": "Moyenne", "justification": "Gestion éducative famille nombreuse", "proposedWorkshops": ["obj1-001"]}}	t	t	t	\N	\N	f	\N	\N	f	\N	\N	f	f	\N	\N	2400	2025-09-04 20:43:02.313683	2025-09-04 20:43:02.313683
fiche-demo-5	FN2024-005	ACTIVITY_DONE	relations-1	org-evs-pap	Famille Moreau - Réinsertion après difficultés sociales	{"name": "Jean-Pierre Martin", "function": "Référent CAP", "structure": "Conseil Départemental", "phone": "0590 80 40 41", "email": "jp.martin@conseil-departemental971.fr"}	{"parentName": "Sylvie Moreau", "parentFirstName": "Sylvie", "parentLastName": "Moreau", "address": "5 Cité HLM Lauricisque, 97139 Les Abymes", "phone": "0690 15 82 37", "email": "s.moreau@hotmail.com", "familyComposition": "Mère célibataire, 1 enfant", "socialSituation": "Sortie difficultés sociales, CDD temps partiel", "housingCondition": "Logement social T2", "mainDifficulties": ["Précarité financière", "Isolement social", "Garde enfant"]}	[{"firstName": "Yanis", "lastName": "Moreau", "birthDate": "2014-08-19", "age": 10, "schoolLevel": "CM1", "school": "École Boisripeaux", "difficulties": "Troubles concentration liés au contexte familial"}]	{"obj-4": {"priority": "Très haute", "justification": "Stabilisation emploi et formation", "proposedWorkshops": ["obj4-001", "obj4-002"]}, "obj-6": {"priority": "Haute", "justification": "Gestion budget avec revenus précaires", "proposedWorkshops": ["obj6-001", "obj6-002"]}, "obj-1": {"priority": "Moyenne", "justification": "Renforcement du lien parent-enfant", "proposedWorkshops": ["obj1-001"]}}	t	t	t	\N	\N	t	\N	\N	f	\N	\N	f	f	\N	\N	900	2025-09-04 20:43:02.313683	2025-09-04 20:43:02.313683
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.organizations (org_id, name, contact, contact_name, contact_email, contact_phone, epci, epci_id, created_at) FROM stdin;
org-feves-1	FEVES Guadeloupe et Saint-Martin	Coordination régionale des dispositifs CAP	Marie Dubois	coordination@fevesguadeloupeetsaintmartin.org	0590 12 34 56	Basse-Terre	epci-basse-terre	2025-09-04 20:41:33.930802
org-cd-1	Conseil Départemental de la Guadeloupe	Service enfance et famille	Jean-Pierre Martin	enfance@conseil-departemental971.fr	0590 80 40 40	Basse-Terre	epci-basse-terre	2025-09-04 20:41:33.930802
org-evs-basse-terre	EVS Centre Social de Basse-Terre	Accompagnement familles Basse-Terre	Sophie Leroy	accueil@evs-basse-terre.org	0590 81 45 67	Basse-Terre	epci-basse-terre	2025-09-04 20:41:33.930802
org-evs-pap	EVS Pointe-à-Pitre Solidarité	Soutien aux familles urbaines	Marc Clémenté	contact@evs-pap.org	0590 82 13 45	Pointe-à-Pitre	epci-pointe-a-pitre	2025-09-04 20:41:33.930802
org-evs-marie-galante	EVS Marie-Galante Entraide	Accompagnement familles insulaires	Lucie Moreau	info@evs-marie-galante.org	0590 97 85 42	Marie-Galante	epci-marie-galante	2025-09-04 20:41:33.930802
org-cs-1	CS Les Abymes Solidarité	Centre social des Abymes	Patricia Céleste	direction@cs-abymes.org	0590 20 15 30	Pointe-à-Pitre	epci-pointe-a-pitre	2025-09-04 20:41:33.930802
org-cs-2	CS Gosier Famille Plus	Accompagnement familles Gosier	Claude Bélénus	contact@cs-gosier.org	0590 84 75 29	Pointe-à-Pitre	epci-pointe-a-pitre	2025-09-04 20:41:33.930802
org-cs-3	CS Sainte-Rose Nature	Centre social rural	Martine Gourdin	accueil@cs-sainte-rose.org	0590 28 65 41	Basse-Terre	epci-basse-terre	2025-09-04 20:41:33.930802
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.users (id, email, password_hash, first_name, last_name, role, structure, phone, org_id, is_active, created_at, updated_at) FROM stdin;
admin-1	admin@passerelle.cap	$2b$12$.Ly/xr947c91VG0n4r/FIe9qapkSxhe5ufNWR6O/.h29VsU/TU7E.	Admin	Principal	ADMIN	FEVES Guadeloupe	0590 111 111	org-feves-1	t	2025-09-04 10:45:01.007199	2025-09-04 10:45:01.007199
emetteur-1	emetteur@tas.cap	$2b$12$o5GIWdnC8ulSxh/sRjNv..nwI3jjp5PgkkOLwYcEIEocwS7Z8w.xO	Marie	Émetteur	EMETTEUR	FEVES Guadeloupe Central	0590 222 222	org-feves-1	t	2025-09-04 10:45:01.007199	2025-09-04 10:45:01.007199
relations-1	relations@feves.cap	$2b$12$Isb9jlU.MVRqKzFqIf.WxuN/rVqNP1TlDFVV/Lwfa0aMrCfYErcqK	Sophie	Relations	RELATIONS_EVS	FEVES Guadeloupe Central	0590 444 444	org-feves-1	t	2025-09-04 10:45:01.007199	2025-09-04 10:45:01.007199
evs-1	evs@association.cap	$2b$12$.7/3Io2.xlvuUdtQQjF3beH3z4CdZLpR.xJkpViXAYy4pPJCGy/5S	Jean	Martin	EVS_CS	EVS Basse-Terre	0590 555 555	org-evs-1	t	2025-09-04 10:45:01.007199	2025-09-04 10:45:01.007199
suivi-1	suivi@feves.cap	$2b$12$UgwuppbtHLVs9ol/QvQNtuVb94c1aEhz/OpfUni5KHYoonEO5kXbi	Pierre	Suivi	SUIVI_PROJETS	FEVES Guadeloupe Central	0590 333 333	org-feves-1	t	2025-09-04 10:45:01.007199	2025-09-04 10:45:01.007199
cd-1	cd@conseil.dep	$2b$12$1S9BxTYdRkVrROiqT4V97ecd1jEBVHBZPJ5Du3Vm.UHXcmT5cLzmO	Conseil	Départemental	CD	Conseil Départemental de la Guadeloupe	0590 777 777	\N	t	2025-09-04 10:45:01.007199	2025-09-04 10:45:01.007199
\.


--
-- Data for Name: workshop_objectives; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.workshop_objectives (id, code, name, description, "order", created_at) FROM stdin;
obj-1	OBJ1	Développement de l'enfant et parentalité	Accompagnement des parents dans le développement harmonieux de leur enfant	1	2025-09-04 20:41:59.939245
obj-2	OBJ2	Scolarité et accompagnement éducatif	Soutien scolaire et aide aux devoirs pour la réussite éducative	2	2025-09-04 20:41:59.939245
obj-3	OBJ3	Santé et bien-être familial	Sensibilisation à la santé et promotion du bien-être familial	3	2025-09-04 20:41:59.939245
\.


--
-- Data for Name: workshops; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.workshops (id, objective_id, name, description) FROM stdin;
obj1-001	obj-1	Ateliers parentalité positive	Méthodes d'éducation bienveillante et communication parent-enfant
obj1-002	obj-1	Éveil et développement 0-3 ans	Activités d'éveil pour les tout-petits et accompagnement parental
obj1-003	obj-1	Gestion des émotions enfant	Apprendre à accompagner les émotions de l'enfant
obj2-001	obj-2	Soutien scolaire primaire	Aide aux devoirs et rattrapage scolaire niveau élémentaire
obj2-002	obj-2	Accompagnement collège/lycée	Soutien méthodologique et disciplinaire pour adolescents
obj2-003	obj-2	Orientation et projet professionnel	Aide à l'orientation scolaire et professionnelle
obj3-001	obj-3	Prévention santé famille	Sensibilisation aux questions de santé publique
obj3-002	obj-3	Nutrition et alimentation	Ateliers cuisine et éducation nutritionnelle
obj3-003	obj-3	Activités physiques famille	Sports et activités physiques en famille
\.


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: comments comments_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.comments
    ADD CONSTRAINT comments_pkey PRIMARY KEY (id);


--
-- Name: epcis epcis_name_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.epcis
    ADD CONSTRAINT epcis_name_unique UNIQUE (name);


--
-- Name: epcis epcis_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.epcis
    ADD CONSTRAINT epcis_pkey PRIMARY KEY (id);


--
-- Name: fiche_navettes fiche_navettes_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.fiche_navettes
    ADD CONSTRAINT fiche_navettes_pkey PRIMARY KEY (id);


--
-- Name: fiche_navettes fiche_navettes_ref_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.fiche_navettes
    ADD CONSTRAINT fiche_navettes_ref_unique UNIQUE (ref);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (org_id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: workshop_objectives workshop_objectives_code_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workshop_objectives
    ADD CONSTRAINT workshop_objectives_code_unique UNIQUE (code);


--
-- Name: workshop_objectives workshop_objectives_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workshop_objectives
    ADD CONSTRAINT workshop_objectives_pkey PRIMARY KEY (id);


--
-- Name: workshops workshops_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workshops
    ADD CONSTRAINT workshops_pkey PRIMARY KEY (id);


--
-- Name: audit_logs_actor_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX audit_logs_actor_idx ON public.audit_logs USING btree (actor_id);


--
-- Name: audit_logs_created_at_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX audit_logs_created_at_idx ON public.audit_logs USING btree (created_at);


--
-- Name: audit_logs_entity_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX audit_logs_entity_idx ON public.audit_logs USING btree (entity_id);


--
-- Name: comments_fiche_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX comments_fiche_idx ON public.comments USING btree (fiche_id);


--
-- Name: epcis_name_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX epcis_name_idx ON public.epcis USING btree (name);


--
-- Name: fiche_navettes_assigned_org_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX fiche_navettes_assigned_org_idx ON public.fiche_navettes USING btree (assigned_org_id);


--
-- Name: fiche_navettes_emitter_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX fiche_navettes_emitter_idx ON public.fiche_navettes USING btree (emitter_id);


--
-- Name: fiche_navettes_ref_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX fiche_navettes_ref_idx ON public.fiche_navettes USING btree (ref);


--
-- Name: fiche_navettes_state_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX fiche_navettes_state_idx ON public.fiche_navettes USING btree (state);


--
-- Name: organizations_epci_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX organizations_epci_idx ON public.organizations USING btree (epci_id);


--
-- Name: users_email_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX users_email_idx ON public.users USING btree (email);


--
-- Name: users_role_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX users_role_idx ON public.users USING btree (role);


--
-- Name: workshops_objective_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX workshops_objective_idx ON public.workshops USING btree (objective_id);


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO neon_superuser WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,UPDATE ON TABLES TO neon_superuser WITH GRANT OPTION;


--
-- PostgreSQL database dump complete
--

\unrestrict mvfcPOe13LAZND3a2j1bTNG56UgirhTD3ELDL2pln3ZlzbOdK9N2vfXisDPrUq2

