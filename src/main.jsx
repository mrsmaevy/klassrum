import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App.jsx';
import { StudentCheckIn, StudentExitTicket } from './student.jsx';

const params = new URLSearchParams(window.location.search);
const student = params.get('student');
const props = { boardId: params.get('boardId'), question: params.get('q') };

createRoot(document.getElementById('root')).render(
  student === 'checkin' ? <StudentCheckIn {...props} />
    : student === 'exitticket' ? <StudentExitTicket {...props} />
    : <App />
);
