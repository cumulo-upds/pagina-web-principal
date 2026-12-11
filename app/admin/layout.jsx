import styles from './admin.module.css';

export const metadata = {
  title: 'Panel editorial | Cúmulo',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <main className={styles.shell} lang="es-BO">
      <header className={styles.masthead}>
        <img src="/assets/cumulo-logo.svg" alt="Cúmulo" width="118" height="48" />
        <span>Panel editorial</span>
      </header>
      <div className={styles.content}>{children}</div>
    </main>
  );
}
