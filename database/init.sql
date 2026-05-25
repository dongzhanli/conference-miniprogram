-- 行业会议报名缴费小程序 - SQLite 版本

-- 1. 用户表
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT,
  name TEXT,
  company TEXT,
  position TEXT,
  email TEXT,
  avatar TEXT,
  status INTEGER DEFAULT 1,
  view_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE INDEX idx_users_status ON users(status);

-- 2. 会议表
DROP TABLE IF EXISTS conferences;
CREATE TABLE conferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT,
  cover_image TEXT,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  location TEXT,
  address TEXT,
  latitude REAL,
  longitude REAL,
  agenda TEXT,
  guests TEXT,
  organizer TEXT,
  contact_phone TEXT,
  contact_email TEXT,
  status INTEGER DEFAULT 1,
  view_count INTEGER DEFAULT 0,
  max_participants INTEGER DEFAULT 0,
  banner TEXT,
  refund_policy TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime'))
);

CREATE INDEX idx_conferences_status ON conferences(status);
CREATE INDEX idx_conferences_start_time ON conferences(start_time);

-- 3. 票种表
DROP TABLE IF EXISTS tickets;
CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conference_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price REAL DEFAULT 0,
  quota INTEGER DEFAULT 0,
  sold_count INTEGER DEFAULT 0,
  start_time TEXT,
  end_time TEXT,
  status INTEGER DEFAULT 1,
  view_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (conference_id) REFERENCES conferences(id) ON DELETE CASCADE
);

CREATE INDEX idx_tickets_conference ON tickets(conference_id);

-- 4. 报名表
DROP TABLE IF EXISTS registrations;
CREATE TABLE registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  conference_id INTEGER NOT NULL,
  ticket_id INTEGER,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  company TEXT,
  position TEXT,
  email TEXT,
  id_card TEXT,
  invoice_type INTEGER DEFAULT 0,
  invoice_title TEXT,
  invoice_tax_no TEXT,
  invoice_email TEXT,
  accommodation INTEGER DEFAULT 0,
  special_needs TEXT,
  status INTEGER DEFAULT 1,
  view_count INTEGER DEFAULT 0,
  cancel_reason TEXT,
  refund_amount REAL,
  refund_reason TEXT,
  refund_status INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, conference_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (conference_id) REFERENCES conferences(id) ON DELETE CASCADE,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL
);

CREATE INDEX idx_registrations_user ON registrations(user_id);
CREATE INDEX idx_registrations_conference ON registrations(conference_id);
CREATE INDEX idx_registrations_status ON registrations(status);

-- 5. 订单表
DROP TABLE IF EXISTS orders;
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT UNIQUE NOT NULL,
  registration_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  status INTEGER DEFAULT 0,
  pay_method TEXT,
  pay_time TEXT,
  pay_transaction_id TEXT,
  expire_time TEXT,
  close_reason TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_orders_registration ON orders(registration_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);

-- 6. 签到表
DROP TABLE IF EXISTS sign_ins;
CREATE TABLE sign_ins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  registration_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  conference_id INTEGER NOT NULL,
  sign_time TEXT NOT NULL,
  method INTEGER DEFAULT 1,
  operator_id INTEGER,
  location TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (conference_id) REFERENCES conferences(id) ON DELETE CASCADE
);

CREATE INDEX idx_sign_ins_conference ON sign_ins(conference_id);

-- 7. 发票表
DROP TABLE IF EXISTS invoices;
CREATE TABLE invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  registration_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  type INTEGER NOT NULL,
  title TEXT NOT NULL,
  tax_no TEXT,
  bank_name TEXT,
  bank_account TEXT,
  address TEXT,
  phone TEXT,
  amount REAL NOT NULL,
  email TEXT NOT NULL,
  status INTEGER DEFAULT 0,
  invoice_url TEXT,
  invoice_no TEXT,
  error_msg TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_invoices_order ON invoices(order_id);
CREATE INDEX idx_invoices_status ON invoices(status);

-- 8. 消息表
DROP TABLE IF EXISTS messages;
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  related_id INTEGER,
  is_read INTEGER DEFAULT 0,
  read_at TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_messages_user ON messages(user_id);
CREATE INDEX idx_messages_is_read ON messages(is_read);

-- 9. 管理员表
DROP TABLE IF EXISTS admins;
CREATE TABLE admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT DEFAULT 'editor',
  permissions TEXT,
  last_login_at TEXT,
  last_login_ip TEXT,
  status INTEGER DEFAULT 1,
  view_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime'))
);

-- 插入默认管理员账号 (密码: admin123，bcrypt哈希)
INSERT INTO admins (username, password_hash, name, role, permissions, status)
VALUES ('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZRGdjGj/n3/ItB/XBG/eCknfIrqS6', '超级管理员', 'superadmin', '["*"]', 1);

-- 触发器：自动更新 updated_at
CREATE TRIGGER update_users_updated_at AFTER UPDATE ON users BEGIN
  UPDATE users SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER update_conferences_updated_at AFTER UPDATE ON conferences BEGIN
  UPDATE conferences SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER update_tickets_updated_at AFTER UPDATE ON tickets BEGIN
  UPDATE tickets SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER update_registrations_updated_at AFTER UPDATE ON registrations BEGIN
  UPDATE registrations SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER update_orders_updated_at AFTER UPDATE ON orders BEGIN
  UPDATE orders SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER update_invoices_updated_at AFTER UPDATE ON invoices BEGIN
  UPDATE invoices SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;

CREATE TRIGGER update_admins_updated_at AFTER UPDATE ON admins BEGIN
  UPDATE admins SET updated_at = datetime('now','localtime') WHERE id = NEW.id;
END;
