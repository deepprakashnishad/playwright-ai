import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';

/**
 * Placeholder pages - replaced in Step 4 (React foundation).
 */
function ProjectsPage() {
  return (
    <Box p={4}>
      <Typography variant="h4">Projects</Typography>
      <Typography color="text.secondary" mt={1}>
        Project list will be implemented in the next step.
      </Typography>
    </Box>
  );
}

function NotFoundPage() {
  return (
    <Box p={4}>
      <Typography variant="h4">404 - Not Found</Typography>
    </Box>
  );
}

function App() {
  return (
    <Routes>
      <Route index element={<Navigate to="/projects" replace />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
