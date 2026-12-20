
import api from "./axios";

export const registerOrganizer = async (organizerData) => {
  const response = await api.post("/auth/register", organizerData);
  return response.data;
};

export const loginOrganizer = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};
