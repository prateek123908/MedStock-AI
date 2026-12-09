
import { useEffect, useState, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Html,
  Stars,
  Line,
} from "@react-three/drei";
import {
  getFacilities,
  getInventory,
  getTransfers,
} from "../services/api";

function getStockHealth(items) {
  if (!items.length) return 0;

  const stock = items.reduce(
    (sum, item) => sum + Number(item.stock || 0),
    0
  );

  const safety = items.reduce(
    (sum, item) => sum + Number(item.safety_stock || 0),
    0
  );

  if (!safety) return stock > 0 ? 100 : 0;

  return Math.min(100, Math.round((stock / safety) * 100));
}

function getStockColor(stock) {
  if (stock >= 80) return "#22c55e";
  if (stock >= 40) return "#f59e0b";
  return "#ef4444";
}

function HospitalNode({ hospital, onSelect }) {
  return (
    <group position={hospital.position}>
      <mesh
        onClick={() => onSelect(hospital)}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshStandardMaterial
          color={hospital.color}
          emissive={hospital.color}
          emissiveIntensity={0.5}
        />
      </mesh>

      <mesh scale={1.35}>
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshBasicMaterial
          color={hospital.color}
          transparent
          opacity={0.12}
        />
      </mesh>

      <Html position={[0, 0.75, 0]} center>
        <div style={{
          background: "#111827",
          color: "white",
          padding: "8px 12px",
          borderRadius: "8px",
          width: "150px",
          textAlign: "center",
          border: `1px solid ${hospital.color}`,
          fontSize: "11px",
        }}>
          <strong>{hospital.name}</strong>
          <div style={{ color: hospital.color, marginTop: "4px" }}>
            Stock health: {hospital.stock}%
          </div>
        </div>
      </Html>
    </group>
  );
}

function TransferConnection({ transfer, from, to, index }) {
  const pulseRef = useRef();

  const color =
    transfer.status === "APPROVED" ? "#22c55e" : "#38bdf8";

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;

    const progress = (clock.elapsedTime * 0.35 + index * 0.2) % 1;

    pulseRef.current.position.set(
      from.position[0] +
        (to.position[0] - from.position[0]) * progress,
      from.position[1] +
        (to.position[1] - from.position[1]) * progress,
      from.position[2] +
        (to.position[2] - from.position[2]) * progress
    );
  });

  const middle = [
    (from.position[0] + to.position[0]) / 2,
    (from.position[1] + to.position[1]) / 2 + 0.35,
    (from.position[2] + to.position[2]) / 2,
  ];

  return (
    <group>
      <Line
        points={[from.position, to.position]}
        color={color}
        lineWidth={2}
        transparent
        opacity={0.8}
      />

      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshBasicMaterial
          color={color}
          toneMapped={false}
        />
      </mesh>

      <Html position={middle} center>
        <div style={{
          background: "#111827",
          border: `1px solid ${color}`,
          borderRadius: "7px",
          padding: "5px 9px",
          color: "white",
          fontSize: "10px",
          whiteSpace: "nowrap",
          textAlign: "center",
        }}>
          <strong>{transfer.medicine}</strong>
          <div style={{ color }}>
            {transfer.quantity} units · {transfer.status}
          </div>
        </div>
      </Html>
    </group>
  );
}

export default function HealthcareNetwork3D() {
  const [hospitals, setHospitals] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadNetwork(initial = false) {
      try {
        if (initial) setLoading(true);
        setError("");

        const [
          facilityResponse,
          inventoryResponse,
          transferResponse,
        ] = await Promise.all([
          getFacilities(),
          getInventory(),
          getTransfers(),
        ]);

        const facilityData =
          facilityResponse.data.facilities || facilityResponse.data;

        const inventoryData =
          inventoryResponse.data.inventory || inventoryResponse.data;

        const transferData =
          transferResponse.data.transfers || transferResponse.data;

        if (
          !Array.isArray(facilityData) ||
          !Array.isArray(inventoryData) ||
          !Array.isArray(transferData)
        ) {
          throw new Error("Unexpected data received from the server.");
        }

        const networkData = facilityData.map((facility, index) => {
          const facilityItems = inventoryData.filter(
            (item) =>
              String(item.facility_id) === String(facility.id)
          );

          const stock = getStockHealth(facilityItems);

          return {
            id: facility.id,
            name: facility.name,
            location: facility.location,
            stock,
            color: getStockColor(stock),
            totalItems: facilityItems.length,
            totalStock: facilityItems.reduce(
              (sum, item) => sum + Number(item.stock || 0),
              0
            ),
            position: [
              (index - (facilityData.length - 1) / 2) * 3,
              index % 2 === 1 ? 1.5 : 0,
              0,
            ],
          };
        });

        if (active) {
          setHospitals(networkData);
          setTransfers(transferData);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail ||
              err.message ||
              "Unable to load healthcare network."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadNetwork(true);

const interval = setInterval(() => {
  loadNetwork(false);
}, 10000);

return () => {
  active = false;
  clearInterval(interval);
};
  }, []);

  const visibleTransfers = transfers.filter(
    (transfer) =>
      transfer.status === "PENDING" ||
      transfer.status === "APPROVED"
  );

  return (
    <div style={{
      width: "100%",
      height: "480px",
      background: "#080f1e",
      borderRadius: "16px",
      overflow: "hidden",
      position: "relative",
    }}>
      {loading && (
        <div style={overlayStyle}>
          Loading healthcare network...
        </div>
      )}

      {!loading && error && (
        <div style={{ ...overlayStyle, color: "#f87171" }}>
          {error}
        </div>
      )}

      {!loading && !error && hospitals.length === 0 && (
        <div style={overlayStyle}>
          No healthcare facilities found.
        </div>
      )}

      {!loading && !error && hospitals.length > 0 && (
        <Canvas camera={{ position: [0, 4, 8], fov: 50 }}>
          <ambientLight intensity={1.5} />
          <pointLight position={[5, 5, 5]} intensity={2} />

          <Stars
            radius={50}
            depth={30}
            count={1000}
            factor={3}
            fade
          />

          {visibleTransfers.map((transfer, index) => {
            const from = hospitals.find(
              (hospital) =>
                String(hospital.id) === String(transfer.donor_id)
            );

            const to = hospitals.find(
              (hospital) =>
                String(hospital.id) === String(transfer.receiver_id)
            );

            if (!from || !to) return null;

            return (
              <TransferConnection
                key={transfer.proposal_id}
                transfer={transfer}
                from={from}
                to={to}
                index={index}
              />
            );
          })}

          {hospitals.map((hospital) => (
            <HospitalNode
              key={hospital.id}
              hospital={hospital}
              onSelect={setSelected}
            />
          ))}

          <OrbitControls enableZoom enablePan />
        </Canvas>
      )}

      {selected && (
        <div style={{
          position: "absolute",
          bottom: 15,
          left: 15,
          background: "#111827",
          color: "white",
          padding: "14px",
          borderRadius: "10px",
          border: "1px solid #334155",
          zIndex: 2,
        }}>
          <strong>{selected.name}</strong>
          <p>Stock health: {selected.stock}%</p>
          <p>Available stock units: {selected.totalStock}</p>
          <p>Medicine records: {selected.totalItems}</p>
          <p>Location: {selected.location || "Not available"}</p>
          <button onClick={() => setSelected(null)}>Close</button>
        </div>
      )}

      <div style={{
        position: "absolute",
        top: 15,
        left: 15,
        color: "#cbd5e1",
        fontSize: "12px",
        pointerEvents: "none",
      }}>
        DRAG TO ROTATE · SCROLL TO ZOOM · CLICK A HOSPITAL
      </div>
    </div>
  );
}

const overlayStyle = {
  position: "absolute",
  inset: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#cbd5e1",
  fontSize: "14px",
};
