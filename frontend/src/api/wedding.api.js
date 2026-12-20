import api from "./axios";

export const getWeddings = async () => {
  const response = await api.get("/weddings");
  return response.data;
};

export const getWedding = async (weddingId) => {
  const response = await api.get(`/weddings/${weddingId}`);
  return response.data;
};

export const createWedding = async (weddingData) => {
  const response = await api.post("/weddings", weddingData);
  return response.data;
};

export const updateWedding = async (weddingId, weddingData) => {
  const response = await api.put(
    `/weddings/${weddingId}`,
    weddingData
  );
  return response.data;
};

export const archiveWedding = async (weddingId) => {
  const response = await api.delete(`/weddings/${weddingId}`);
  return response.data;
};


export const getGuests = async (weddingId) => {
  const response = await api.get(`/weddings/${weddingId}/guests`);
  return response.data;
};

export const getTables = async (weddingId) => {
  const response = await api.get(`/weddings/${weddingId}/tables`);
  return response.data;
};

export const getActiveAssignments = async (weddingId) => {
  const response = await api.get(
    `/weddings/${weddingId}/assignments/active`
  );
  return response.data;
};

export const createGuest = async (weddingId, guestData) => {
  const response = await api.post(
    `/weddings/${weddingId}/guests`,
    guestData
  );

  return response.data;
};

export const updateGuest = async (weddingId, guestId, guestData) => {
  const response = await api.put(
    `/weddings/${weddingId}/guests/${guestId}`,
    guestData
  );

  return response.data;
};

export const deleteGuest = async (weddingId, guestId) => {
  const response = await api.delete(
    `/weddings/${weddingId}/guests/${guestId}`
  );

  return response.data;
};

export const createTable = async (weddingId, tableData) => {
  const response = await api.post(
    `/weddings/${weddingId}/tables`,
    tableData
  );
  return response.data;
};

export const updateTable = async (weddingId, tableId, tableData) => {
  const response = await api.put(
    `/weddings/${weddingId}/tables/${tableId}`,
    tableData
  );
  return response.data;
};

export const deleteTable = async (weddingId, tableId) => {
  const response = await api.delete(
    `/weddings/${weddingId}/tables/${tableId}`
  );
  return response.data;
};


export const getConstraints = async (weddingId) => {
  const response = await api.get(
    `/weddings/${weddingId}/constraints`
  );
  return response.data;
};

export const createConstraint = async (weddingId, constraintData) => {
  const response = await api.post(
    `/weddings/${weddingId}/constraints`,
    constraintData
  );
  return response.data;
};

export const updateConstraint = async (
  weddingId,
  constraintId,
  constraintData
) => {
  const response = await api.put(
    `/weddings/${weddingId}/constraints/${constraintId}`,
    constraintData
  );
  return response.data;
};

export const deleteConstraint = async (weddingId, constraintId) => {
  const response = await api.delete(
    `/weddings/${weddingId}/constraints/${constraintId}`
  );
  return response.data;
};

export const getConstraint = async (weddingId, constraintId) => {
  const response = await api.get(
    `/weddings/${weddingId}/constraints/${constraintId}`
  );
  return response.data;
};



export const optimizeWedding = async (weddingId) => {
  const response = await api.post(
    `/weddings/${weddingId}/optimize`,
    {}
  );
  return response.data;
};

export const getAssignments = async (weddingId, version) => {
  const response = await api.get(
    `/weddings/${weddingId}/assignments/${version}`
  );
  return response.data;
};



export const moveGuest = async (
  weddingId,
  version,
  guestId,
  tableId,
  seatNumber
) => {
  const response = await api.patch(
    `/weddings/${weddingId}/assignments/${version}/guests/${guestId}`,
    { tableId, seatNumber }
  );

  return response.data;
};

export const publishAssignment = async (weddingId, version) => {
  const response = await api.post(
    `/weddings/${weddingId}/assignments/${version}/publish`
  );

  return response.data;
};


export const getPublishedVersions = async (weddingId) => {
  const response = await api.get(
    `/weddings/${weddingId}/assignments/versions`
  );

  return response.data;
};

export const restoreAssignmentVersion = async (weddingId, version) => {
  const response = await api.post(
    `/weddings/${weddingId}/assignments/${version}/restore`
  );

  return response.data;
};

export const deletePublishedVersion = async (weddingId, version) => {
  const response = await api.delete(
    `/weddings/${weddingId}/assignments/${version}`
  );

  return response.data;
};


export const getArchivedWeddings = async () => {
  const response = await api.get("/weddings/archived");
  return response.data;
};

export const restoreWedding = async (weddingId) => {
  const response = await api.patch(
    `/weddings/${weddingId}/restore`
  );
  return response.data;
};
