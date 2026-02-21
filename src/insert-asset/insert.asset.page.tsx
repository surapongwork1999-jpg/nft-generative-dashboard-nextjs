"use client";
import { useState } from "react";
import Link from "next/link";
import Header from "../components/header.component";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function InsertAssetPage(props: any) {
    const router = useRouter();
    const [topLayoutImages, setTopLayoutImages] = useState<string[]>([]);
    const [midLayoutImages, setMidLayoutImages] = useState<string[]>([]);
    const [bottomLayoutImages, setBottomLayoutImages] = useState<string[]>([]);
    const maxImages = 10;

    const handleImageChange = (
        event: React.ChangeEvent<HTMLInputElement>,
        setImageState: React.Dispatch<React.SetStateAction<string[]>>,
        imagesState: string[]
    ) => {
        const files = event.target.files;
        if (files) {
            Array.from(files).forEach((file) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    if (typeof reader.result === "string") {
                        setImageState((prevImages) => [...prevImages, reader.result as string]);
                    }
                };
                reader.readAsDataURL(file);
            });
        }
    };

    const handleRemoveImage = (
        index: number,
        setImageState: React.Dispatch<React.SetStateAction<string[]>>,
        imagesState: string[]
    ) => {
        setImageState(imagesState.filter((_, i) => i !== index));
    };

    const onSubmit = () => {
        const existingData = JSON.parse(localStorage.getItem("projectData") || "[]");
        const projectDataDraft = JSON.parse(localStorage.getItem("projectDataDraft") || "{}");

        const newProject = {
            ...projectDataDraft,
            topLayoutImages,
            midLayoutImages,
            bottomLayoutImages
        };

        localStorage.setItem("projectData", JSON.stringify([...existingData, newProject]));
        localStorage.removeItem("projectDataDraft");

        alert("Project saved successfully!");
        router.push("/dashboard");
    };

    const onCancel = () => {
        localStorage.removeItem("projectDataDraft");
        setTopLayoutImages([]);
        setMidLayoutImages([]);
        setBottomLayoutImages([]);
        alert("Canceled and cleared draft.");
    };

    return (
        <div className="flex flex-col w-full h-screen relative">
            <Header headerName="New/Assets" />
            <div className="flex flex-wrap gap-3 gap-y-3 justify-center items-center mt-[10px] w-full">
                {[
                    { label: "Top", images: topLayoutImages, setImages: setTopLayoutImages },
                    { label: "Mid", images: midLayoutImages, setImages: setMidLayoutImages },
                    { label: "Bottom", images: bottomLayoutImages, setImages: setBottomLayoutImages }
                ].map(({ label, images, setImages }) => (
                    <div
                        key={label}
                        className="flex flex-wrap flex-col justify-center items-center bg-white border-mainGreen border-2 mt-[20px] w-[500px] rounded-lg"
                    >
                        <span className="pl-2 text-mainGreen w-[95%] mt-3">
                            Select {label} Layout [{images.length}/{maxImages}]
                        </span>
                        <label
                            htmlFor={`file-upload-${label.toLowerCase()}`}
                            className="flex flex-wrap flex-col justify-center items-center bg-[#CDCDCD] w-[95%] h-[100px] rounded-lg m-3 cursor-pointer"
                        >
                            {images.length < maxImages ? (
                                <span className="text-white w-[95%] mt-3 text-center text-[20px]">+ Select Image</span>
                            ) : (
                                <span className="text-center text-red-500">Maximum images reached</span>
                            )}
                        </label>
                        <input
                            id={`file-upload-${label.toLowerCase()}`}
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => handleImageChange(e, setImages, images)}
                            disabled={images.length >= maxImages}
                        />
                        <div className="flex flex-wrap justify-center">
                            {images.map((image, index) => (
                                <div key={index} className="relative m-2">
                                    <Image
                                        width={100}
                                        height={100}
                                        src={image}
                                        alt={`Selected ${index + 1}`}
                                        className="w-24 h-24 object-cover rounded-md"
                                    />
                                    <button
                                        onClick={() => handleRemoveImage(index, setImages, images)}
                                        className="absolute top-0 right-0 text-white bg-red-500 rounded-full w-6 h-6"
                                    >
                                        x
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
                <div className="flex gap-4 mt-4">
                    <button onClick={onSubmit} className="bg-mainGreen text-white py-2 px-4 rounded">
                        Submit
                    </button>
                    <button onClick={onCancel} className="bg-red-500 text-white py-2 px-4 rounded">
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
