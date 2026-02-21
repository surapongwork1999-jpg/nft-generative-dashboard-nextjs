import Link from "next/link";
import Image from "next/image";
import Warning from "../../public/Warning.svg";

// This component now receives projects as a prop
const DashboardItemsPage = ({ projects }: { projects: any[] }) => {
    return (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {projects.map((project) => (
                <Link
                    key={project._id}
                    href={`/projects/edit?id=${project._id}`}
                    className="group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all hover:shadow-xl"
                >
                    <div className="relative aspect-square overflow-hidden">
                        <Image
                            src={project.thumbnail || Warning}
                            alt={project.projectName}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                            width={320}
                            height={320}
                        />
                        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100">
                            <span className="w-full rounded-lg bg-white py-2 text-center text-sm font-bold text-gray-900">
                                View Details
                            </span>
                        </div>
                    </div>
                    <div className="p-4 text-center">
                        <h4 className="mb-3 text-lg font-bold" title={project.projectName}>
                            {project.projectName || "Untitled Project"}
                        </h4>
                        <div className="flex flex-wrap justify-center gap-2">
                            {!project.launched ? (
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase text-slate-500">
                                    Not Launched
                                </span>
                            ) : (
                                <span className="rounded-full bg-blue-100 px-3 py-1 text-[10px] font-bold uppercase text-blue-600">
                                    Launched
                                </span>
                            )}
                            {project.mintable ? (
                                <span className="rounded-full bg-lime-300 px-3 py-1 text-[10px] font-bold uppercase text-gray-900">
                                    Mintable
                                </span>
                            ) : (
                                <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase text-amber-600">
                                    Not Mintable
                                </span>
                            )}
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
};

export default DashboardItemsPage;
