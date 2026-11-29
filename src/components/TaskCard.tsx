import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCheck, FaEdit, FaEye, FaTrash } from 'react-icons/fa';
import type { Task } from '../types';

interface TaskCardProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, onToggle, onDelete }) => {
  const navigate = useNavigate();
  const toggleLabel = task.completed ? 'Mark as pending' : 'Mark as completed';
  const description =
    task.description.length > 50 ? `${task.description.substring(0, 50)}...` : task.description;

  return (
    <div className="card shadow-sm mb-3" data-testid="task-card">
      <div className="card-body">
        <div className="d-flex align-items-start gap-3">
          <button
            aria-label={toggleLabel}
            className={`btn btn-sm ${task.completed ? 'btn-success' : 'btn-outline-secondary'}`}
            title={toggleLabel}
            type="button"
            onClick={() => onToggle(task.id)}
          >
            <FaCheck />
          </button>
          <div className="flex-grow-1 min-w-0">
            <h5
              className={`mb-1 task-card-title ${
                task.completed ? 'text-decoration-line-through text-muted' : ''
              }`}
            >
              {task.title}
            </h5>
            <p className={`mb-0 task-card-title ${task.completed ? 'text-muted' : ''}`}>
              {description}
            </p>
          </div>
        </div>
        <div className="btn-group w-100 mt-3">
          <button
            aria-label="View details"
            className="btn btn-sm btn-outline-primary"
            title="View details"
            type="button"
            onClick={() => navigate(`/tasks/${task.id}`)}
          >
            <FaEye />
          </button>
          <button
            aria-label="Edit task"
            className="btn btn-sm btn-outline-secondary"
            title="Edit task"
            type="button"
            onClick={() => navigate(`/tasks/edit/${task.id}`)}
          >
            <FaEdit />
          </button>
          <button
            aria-label="Delete task"
            className="btn btn-sm btn-outline-danger"
            title="Delete task"
            type="button"
            onClick={() => onDelete(task.id)}
          >
            <FaTrash />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
