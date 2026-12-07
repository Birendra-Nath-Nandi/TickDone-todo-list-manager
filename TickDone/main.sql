-- TickDone - database schema
--
-- Usage (phpMyAdmin or the MySQL console):
--   mysql -u root -p < main.sql
--
-- The script creates the database when it does not exist yet and recreates the
-- three tables, so re-running it always yields a clean, working install.

CREATE DATABASE IF NOT EXISTS `tickdone_db`
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `tickdone_db`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `todos`;
DROP TABLE IF EXISTS `lists`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
CREATE TABLE `users` (
    `id`                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `username`               VARCHAR(50)  NOT NULL,
    `email`                  VARCHAR(100) NOT NULL,
    `password`               VARCHAR(255) NOT NULL,
    `first_name`             VARCHAR(50)  DEFAULT NULL,
    `last_name`              VARCHAR(50)  DEFAULT NULL,
    `dob`                    DATE         DEFAULT NULL,
    `is_verified`            TINYINT(1)   NOT NULL DEFAULT 0,
    `profile_completed`      TINYINT(1)   NOT NULL DEFAULT 0,
    `verification_token`     CHAR(64)     DEFAULT NULL,
    `password_reset_token`   CHAR(64)     DEFAULT NULL,
    `password_reset_expires` DATETIME     DEFAULT NULL,
    `created_at`             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_username` (`username`),
    UNIQUE KEY `uq_users_email` (`email`),
    KEY `idx_users_verification_token` (`verification_token`),
    KEY `idx_users_password_reset_token` (`password_reset_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Lists (custom folders that group tasks)
-- ---------------------------------------------------------------------------
CREATE TABLE `lists` (
    `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name`       VARCHAR(100) NOT NULL,
    `user_id`    INT UNSIGNED NOT NULL,
    `created_at` TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_lists_user` (`user_id`),
    CONSTRAINT `fk_lists_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------------
CREATE TABLE `todos` (
    `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `task`        VARCHAR(255) NOT NULL,
    `description` TEXT         DEFAULT NULL,
    `completed`   TINYINT(1)   NOT NULL DEFAULT 0,
    `due_date`    DATE         DEFAULT NULL,
    `position`    INT          NOT NULL DEFAULT 0,
    `list_id`     INT UNSIGNED DEFAULT NULL,
    `user_id`     INT UNSIGNED NOT NULL,
    `created_at`  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_todos_user_position` (`user_id`, `position`),
    KEY `idx_todos_list` (`list_id`),
    CONSTRAINT `fk_todos_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_todos_list`
        FOREIGN KEY (`list_id`) REFERENCES `lists` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
