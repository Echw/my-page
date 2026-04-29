import "../../styles/home/Home.scss";
import { Canvas } from "@react-three/fiber";
// @ts-expect-error sss
import Sketch from "./Sketch";

const Home = () => {
  return (
    <div className="canvas_container">
      <Canvas
        camera={{ position: [0, 0, 2], fov: 75 }}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      >
        <Sketch />
      </Canvas>
    </div>
  );
};

export default Home;
