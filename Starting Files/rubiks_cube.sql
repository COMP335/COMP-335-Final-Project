--
-- PostgreSQL database dump
--

\restrict tCyKwhPRx44qKaLD1qHBjawEHgYnapH3XBcZtIw7YhmoOdoYJRvTx7t4o8xP4am

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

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
-- Name: learning_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.learning_status AS ENUM (
    'unlearned',
    'learning',
    'memorized'
);


ALTER TYPE public.learning_status OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: algorithms; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.algorithms (
    algorithm_id bigint NOT NULL,
    name character varying(100) NOT NULL,
    notation text NOT NULL,
    category_id bigint,
    difficulty character varying(30),
    animation_3d_reference text,
    image_2d_reference text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.algorithms OWNER TO postgres;

--
-- Name: algorithms_algorithm_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.algorithms ALTER COLUMN algorithm_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.algorithms_algorithm_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categories (
    category_id bigint NOT NULL,
    category_name character varying(50) NOT NULL,
    description text
);


ALTER TABLE public.categories OWNER TO postgres;

--
-- Name: categories_category_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.categories ALTER COLUMN category_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.categories_category_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: user_algorithm_progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_algorithm_progress (
    user_id bigint NOT NULL,
    algorithm_id bigint NOT NULL,
    status public.learning_status DEFAULT 'unlearned'::public.learning_status NOT NULL,
    status_updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_algorithm_progress OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    user_id bigint NOT NULL,
    username character varying(50) NOT NULL,
    password_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    fullname character varying(100),
    prefer character varying(50)
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.users ALTER COLUMN user_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.users_user_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: algorithms; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.algorithms (algorithm_id, name, notation, category_id, difficulty, animation_3d_reference, image_2d_reference, created_at) FROM stdin;
1	Sune	R U R' U R U2 R'	3	\N	\N	\N	2026-11-30 14:59:48.759435-05
2	Anti-Sune	R U2 R' U' R U' R'	3	\N	\N	\N	2026-11-30 14:59:48.759435-05
\.


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.categories (category_id, category_name, description) FROM stdin;
1	Cross	First-layer cross algorithms
2	F2L	First two layers
3	OLL	Orientation of the last layer
4	PLL	Permutation of the last layer
\.


--
-- Data for Name: user_algorithm_progress; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_algorithm_progress (user_id, algorithm_id, status, status_updated_at) FROM stdin;
1	2	memorized	2026-11-30 15:40:08.343712-05
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (user_id, username, password_hash, created_at, fullname, prefer) FROM stdin;
1	1	$2b$10$8UGTrWQIeseqXDbb6uQvXuXrhyWIOA4kw6S3bQH74SZ5OZwthB3Fm	2026-11-30 15:28:22.185482-05	1	1
2	2	$2b$10$UKUb3jVooL0doztvD/E2L../ioKOk5MLlTINVqFmE9cZxxTHAmx7K	2026-11-30 15:30:43.068278-05	2	2
\.


--
-- Name: algorithms_algorithm_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.algorithms_algorithm_id_seq', 2, true);


--
-- Name: categories_category_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.categories_category_id_seq', 4, true);


--
-- Name: users_user_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_user_id_seq', 2, true);


--
-- Name: algorithms algorithms_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.algorithms
    ADD CONSTRAINT algorithms_pkey PRIMARY KEY (algorithm_id);


--
-- Name: categories categories_category_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_category_name_key UNIQUE (category_name);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (category_id);


--
-- Name: user_algorithm_progress user_algorithm_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_algorithm_progress
    ADD CONSTRAINT user_algorithm_progress_pkey PRIMARY KEY (user_id, algorithm_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: algorithms algorithms_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.algorithms
    ADD CONSTRAINT algorithms_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(category_id);


--
-- Name: user_algorithm_progress user_algorithm_progress_algorithm_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_algorithm_progress
    ADD CONSTRAINT user_algorithm_progress_algorithm_id_fkey FOREIGN KEY (algorithm_id) REFERENCES public.algorithms(algorithm_id) ON DELETE CASCADE;


--
-- Name: user_algorithm_progress user_algorithm_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_algorithm_progress
    ADD CONSTRAINT user_algorithm_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict tCyKwhPRx44qKaLD1qHBjawEHgYnapH3XBcZtIw7YhmoOdoYJRvTx7t4o8xP4am

